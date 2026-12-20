import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { UniqueConstraintError } from 'sequelize';
import type { AuthUser, PaginatedResult } from '../../common/index.js';
import { ClientsRepository, PowerOfAttorney, PowerOfAttorneysRepository } from '../../database/index.js';
import { buildPagination } from '../../utils/index.js';
import type { CreatePoaDto, SearchPoasQueryDto } from './dto/index.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 15;

export interface PoaPartyRecord {
  id: number;
  client_id: number | null;
  guest_client_name: string | null;
  /** Registered client basics (also for archived clients); null for guests. */
  client: { id: number; client_name: string; client_phone: string } | null;
  /** client_name for registered parties, guest_client_name otherwise. */
  display_name: string;
}

export interface PoaRecord {
  id: number;
  power_number: string;
  power_letter: string;
  power_date: string;
  created_by: number | null;
  updated_by: number | null;
  created_at: Date;
  updated_at: Date;
  parties: PoaPartyRecord[];
}

@Injectable()
export class PowerOfAttorneysService {
  constructor(
    private readonly poaRepository: PowerOfAttorneysRepository,
    private readonly clientsRepository: ClientsRepository,
  ) {}

  /**
   * Creates a power of attorney with its parties.
   *
   * Process:
   *  1. Validate parties: at least one; each has EXACTLY ONE of client_id / guest_client_name;
   *     no duplicate client_id.
   *  2. Verify every client_id belongs to an active client.
   *  3. Reject the unique triple (power_letter, power_number, power_date) if used (also by an archived POA).
   *  4. Insert the POA and parties in one transaction (a unique-index race is also mapped to 409).
   *
   * @param dto - `{ power_number, power_letter, power_date, parties[] }`.
   * @param user - Authenticated user (stored as created_by / updated_by).
   * @returns `{ message, poa }` with the parties.
   * @throws BadRequestException - Party rule violated or unknown/archived client_id.
   * @throws ConflictException - Same letter/number/date already exists (active or archived).
   */
  async create(dto: CreatePoaDto, user: AuthUser): Promise<{ message: string; poa: PoaRecord }> {
    const parties = dto.parties.map((p) => {
      const hasClient = p.client_id !== undefined && p.client_id !== null;
      const hasGuest = !!p.guest_client_name;
      if (hasClient === hasGuest) {
        throw new BadRequestException('Each party must have exactly one of client_id or guest_client_name');
      }
      return { client_id: hasClient ? (p.client_id as number) : null, guest_client_name: hasGuest ? (p.guest_client_name as string) : null };
    });

    const clientIds = parties.flatMap((p) => (p.client_id === null ? [] : [p.client_id]));
    if (new Set(clientIds).size !== clientIds.length) {
      throw new BadRequestException('The same client cannot appear twice in one power of attorney');
    }
    if (clientIds.length > 0) {
      const found = new Set((await this.clientsRepository.findByIds(clientIds)).map((c) => c.id));
      const missing = clientIds.filter((id) => !found.has(id));
      if (missing.length > 0) {
        throw new BadRequestException(`Unknown or archived client id(s): ${missing.join(', ')}`);
      }
    }

    const duplicate = await this.poaRepository.findByUnique(dto.power_letter, dto.power_number, dto.power_date, true);
    if (duplicate) throw this.duplicateError(!!duplicate.deleted_at);

    let id: number;
    try {
      id = await this.poaRepository.createWithParties(
        { power_number: dto.power_number, power_letter: dto.power_letter, power_date: dto.power_date, created_by: user.id },
        parties,
      );
    } catch (error) {
      if (error instanceof UniqueConstraintError) throw this.duplicateError(false);
      throw error;
    }

    const poa = await this.loadOrFail(id);
    return { message: 'Power of attorney created successfully', poa };
  }

  /**
   * Lists active POAs (newest date first) with their parties.
   *
   * @param query - `{ q?, page?, limit? }` (defaults 1 / 15).
   * @returns `{ items, pagination }`.
   */
  async search(query: SearchPoasQueryDto): Promise<PaginatedResult<PoaRecord>> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const { rows, count } = await this.poaRepository.search(query.q, limit, (page - 1) * limit);
    return { items: rows.map((r) => this.toRecord(r)), pagination: buildPagination(page, limit, count) };
  }

  /**
   * Returns one active POA with its parties.
   *
   * @param id - POA ID.
   * @returns PoaRecord.
   * @throws NotFoundException - POA not found or archived.
   */
  async findOne(id: number): Promise<PoaRecord> {
    return this.loadOrFail(id);
  }

  /**
   * Returns the active POAs in which a registered client is a party (used by the client details).
   *
   * @param clientId - Client ID.
   * @returns Array of PoaRecord (all parties of each POA included).
   */
  async findByClient(clientId: number): Promise<PoaRecord[]> {
    const rows = await this.poaRepository.findByClientId(clientId);
    return rows.map((r) => this.toRecord(r));
  }

  /**
   * Archives (soft-deletes) a POA. ADMIN only (enforced by the controller).
   *
   * @param id - POA ID.
   * @param user - Authenticated admin.
   * @returns `{ message }`.
   * @throws NotFoundException - POA not found.
   */
  async archive(id: number, user: AuthUser): Promise<{ message: string }> {
    if (!(await this.poaRepository.archive(id, user.id))) {
      throw new NotFoundException(`Power of attorney #${id} not found`);
    }
    return { message: 'Power of attorney archived successfully' };
  }

  /**
   * Loads a POA with parties or throws 404.
   *
   * @param id - POA ID.
   * @returns PoaRecord.
   * @throws NotFoundException - POA not found or archived.
   */
  private async loadOrFail(id: number): Promise<PoaRecord> {
    const poa = await this.poaRepository.findById(id);
    if (!poa) throw new NotFoundException(`Power of attorney #${id} not found`);
    return this.toRecord(poa);
  }

  /**
   * Builds the 409 for a duplicated (letter, number, date).
   *
   * @param archived - True when the existing POA is archived.
   * @returns ConflictException with a clear message.
   */
  private duplicateError(archived: boolean): ConflictException {
    return new ConflictException(
      archived
        ? 'An archived power of attorney with the same letter, number and date exists'
        : 'A power of attorney with the same letter, number and date already exists',
    );
  }

  /**
   * Maps a model (with parties) to the API shape.
   *
   * @param poa - PowerOfAttorney instance.
   * @returns PoaRecord with parties ordered by id.
   */
  private toRecord(poa: PowerOfAttorney): PoaRecord {
    const parties = [...(poa.parties ?? [])].sort((a, b) => a.id - b.id).map((p): PoaPartyRecord => ({
      id: p.id,
      client_id: p.client_id,
      guest_client_name: p.guest_client_name,
      client: p.client
        ? { id: p.client.id, client_name: p.client.client_name, client_phone: p.client.client_phone }
        : null,
      display_name: p.client?.client_name ?? p.guest_client_name ?? '',
    }));
    return {
      id: poa.id,
      power_number: poa.power_number,
      power_letter: poa.power_letter,
      power_date: poa.power_date,
      created_by: poa.created_by ?? null,
      updated_by: poa.updated_by ?? null,
      created_at: poa.created_at,
      updated_at: poa.updated_at,
      parties,
    };
  }
}