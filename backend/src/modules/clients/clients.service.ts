import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { UniqueConstraintError } from 'sequelize';
import type { AuthUser, PaginatedResult, UploadedFileLike } from '../../common/index.js';
import { Client, ClientsRepository } from '../../database/index.js';
import { AttachableType, buildPagination } from '../../utils/index.js';
import { AttachmentsService, type AttachmentRecord } from '../attachments/attachments.service.js';
import { PowerOfAttorneysService, type PoaRecord } from '../power-of-attorneys/power-of-attorneys.service.js';
import type { CreateClientDto, SearchClientsQueryDto, UpdateClientDto } from './dto/index.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 15;
const IDENTITY_REQUIRED = 'Either national_id or passport must be provided';
const ID_PASSPORT_MISMATCH =
  'The national_id and the passport match two different registered clients';

export interface ClientRecord {
  id: number;
  client_name: string;
  client_phone: string;
  client_address: string | null;
  national_id: string | null;
  passport: string | null;
  created_by: number | null;
  updated_by: number | null;
  created_at: Date;
  updated_at: Date;
}

export interface CreateClientResult {
  message: string;
  restored: boolean;
  matched_by: 'national_id' | 'passport' | 'both' | null;
  restored_attachments: number;
  client: ClientRecord;
}

@Injectable()
export class ClientsService {
  constructor(
    private readonly clientsRepository: ClientsRepository,
    private readonly attachmentsService: AttachmentsService,
    private readonly poaService: PowerOfAttorneysService,
  ) {}

  /**
   * Creates a client (optionally with attachments) or restores a matching archived client.
   *
   * Process:
   *  1. Require national_id OR passport.
   *  2. Look up national_id and passport among ALL clients (archived included).
   *  3. Both found but different clients → 409 (ID and passport belong to different clients).
   *  4. One matching client that is ACTIVE → 409 (already registered).
   *  5. Upload the files first (invalid files/storage errors fail before touching the database).
   *  6a. No match → create the client + attachment rows in one transaction.
   *  6b. One ARCHIVED match → in one transaction: restore it, apply the submitted fields that differ
   *      (empty ones are ignored), restore the attachments archived with it, add the new attachments.
   *  7. Any failure after step 5 deletes the uploaded files; unique-index races map to 409.
   *
   * @param dto - Client fields (+ `document_names`).
   * @param files - Optional uploaded files (multipart field `files`).
   * @param user - Authenticated user (created_by / updated_by).
   * @returns `{ message, restored, matched_by, restored_attachments, client }`.
   * @throws BadRequestException - Neither national_id nor passport, or unsupported file.
   * @throws ConflictException - Active duplicate, or ID/passport match different clients.
   * @throws ServiceUnavailableException - Files sent but storage not configured.
   * @throws BadGatewayException - Storage failure.
   */
  async create(dto: CreateClientDto, files: UploadedFileLike[], user: AuthUser): Promise<CreateClientResult> {
    const national_id = dto.national_id ?? null;
    const passport = dto.passport ?? null;
    if (!national_id && !passport) throw new BadRequestException(IDENTITY_REQUIRED);

    const byNationalId = national_id ? await this.clientsRepository.findByNationalId(national_id, true) : null;
    const byPassport = passport ? await this.clientsRepository.findByPassport(passport, true) : null;
    if (byNationalId && byPassport && byNationalId.id !== byPassport.id) {
      throw new ConflictException(ID_PASSPORT_MISMATCH);
    }

    const match = byNationalId ?? byPassport;
    if (match && !match.deleted_at) {
      throw new ConflictException(`A client with the same national_id/passport is already registered (client #${match.id})`);
    }

    const uploaded = await this.attachmentsService.uploadFiles(files, dto.document_names ?? []);
    try {
      if (!match) {
        const client = await this.clientsRepository.createWithAttachments(
          {
            client_name: dto.client_name,
            client_phone: dto.client_phone,
            client_address: dto.client_address ?? null,
            national_id,
            passport,
            created_by: user.id,
            updated_by: user.id,
          },
          uploaded,
          user.id,
        );
        return {
          message: 'Client created successfully',
          restored: false,
          matched_by: null,
          restored_attachments: 0,
          client: this.toRecord(client),
        };
      }

      const { client, restored_attachments } = await this.clientsRepository.restoreArchived(
        match,
        {
          client_name: dto.client_name,
          client_phone: dto.client_phone,
          ...(dto.client_address ? { client_address: dto.client_address } : {}),
          ...(national_id ? { national_id } : {}),
          ...(passport ? { passport } : {}),
        },
        uploaded,
        user.id,
      );
      return {
        message: 'An archived client with the same data was found and has been restored',
        restored: true,
        matched_by: byNationalId && byPassport ? 'both' : byNationalId ? 'national_id' : 'passport',
        restored_attachments,
        client: this.toRecord(client),
      };
    } catch (error) {
      await this.attachmentsService.removeFiles(uploaded.map((u) => u.file_path));
      if (error instanceof UniqueConstraintError) throw new ConflictException(ID_PASSPORT_MISMATCH);
      throw error;
    }
  }

  /**
   * Searches active clients (archived ones are hidden).
   *
   * @param query - `{ q?, page?, limit? }`; `q` matches client_name, national_id or passport.
   * @returns `{ items, pagination }` ordered by name.
   */
  async search(query: SearchClientsQueryDto): Promise<PaginatedResult<ClientRecord>> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const { rows, count } = await this.clientsRepository.search(query.q, limit, (page - 1) * limit);
    return { items: rows.map((r) => this.toRecord(r)), pagination: buildPagination(page, limit, count) };
  }

  /**
   * Returns a client's details with attachments and powers of attorney.
   *
   * @param id - Client ID.
   * @returns `{ client, attachments, poas }`.
   * @throws NotFoundException - Client not found or archived.
   */
  async findOne(id: number): Promise<{ client: ClientRecord; attachments: AttachmentRecord[]; poas: PoaRecord[] }> {
    const client = await this.getActiveOrFail(id);
    const [attachments, poas] = await Promise.all([
      this.attachmentsService.findByEntity(AttachableType.CLIENT , id),
      this.poaService.findByClient(id),
    ]);
    return { client: this.toRecord(client), attachments, poas };
  }

  /**
   * Returns the POAs of a client.
   *
   * @param id - Client ID.
   * @returns Array of POAs with all their parties.
   * @throws NotFoundException - Client not found or archived.
   */
  async findPoas(id: number): Promise<PoaRecord[]> {
    await this.getActiveOrFail(id);
    return this.poaService.findByClient(id);
  }

  /**
   * Updates a client's data.
   *
   * Process: loads the client (404), merges national_id/passport, requires at least one of them,
   * rejects values already used by ANOTHER client (archived included, because the unique index counts them),
   * then saves with updated_by.
   *
   * @param id - Client ID.
   * @param dto - Any subset of the client fields (null clears an optional field).
   * @param user - Authenticated user.
   * @returns `{ message, client }`.
   * @throws NotFoundException - Client not found or archived.
   * @throws BadRequestException - The update would leave neither national_id nor passport.
   * @throws ConflictException - national_id/passport already belongs to another client.
   */
  async update(id: number, dto: UpdateClientDto, user: AuthUser): Promise<{ message: string; client: ClientRecord }> {
    const existing = await this.getActiveOrFail(id);
    const national_id = dto.national_id !== undefined ? dto.national_id : existing.national_id;
    const passport = dto.passport !== undefined ? dto.passport : existing.passport;
    if (!national_id && !passport) throw new BadRequestException(IDENTITY_REQUIRED);

    if (national_id && national_id !== existing.national_id) {
      const other = await this.clientsRepository.findByNationalId(national_id, true);
      if (other && other.id !== id) throw new ConflictException('This national_id belongs to another client');
    }
    if (passport && passport !== existing.passport) {
      const other = await this.clientsRepository.findByPassport(passport, true);
      if (other && other.id !== id) throw new ConflictException('This passport belongs to another client');
    }

    try {
      const updated = await this.clientsRepository.updateById(id, { ...dto, updated_by: user.id });
      if (!updated) throw new NotFoundException(`Client #${id} not found`);
      return { message: 'Client updated successfully', client: this.toRecord(updated) };
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ConflictException('This national_id or passport belongs to another client');
      }
      throw error;
    }
  }

  /**
   * Archives a client and its attachments (soft delete, ADMIN only; enforced by the controller).
   * The data stays intact for historical cases, POAs and companies.
   *
   * @param id - Client ID.
   * @param user - Authenticated admin.
   * @returns `{ message }`.
   * @throws NotFoundException - Client not found or already archived.
   */
  async archive(id: number, user: AuthUser): Promise<{ message: string }> {
    if (!(await this.clientsRepository.archive(id, user.id))) {
      throw new NotFoundException(`Client #${id} not found`);
    }
    return { message: 'Client archived successfully' };
  }

  /**
   * Loads an active client or throws 404.
   *
   * @param id - Client ID.
   * @returns The Client model.
   * @throws NotFoundException - Client not found or archived.
   */
  private async getActiveOrFail(id: number): Promise<Client> {
    const client = await this.clientsRepository.findById(id);
    if (!client) throw new NotFoundException(`Client #${id} not found`);
    return client;
  }

  /**
   * Maps a client model to the public shape.
   *
   * @param client - Client instance.
   * @returns ClientRecord.
   */
  private toRecord(client: Client): ClientRecord {
    return {
      id: client.id,
      client_name: client.client_name,
      client_phone: client.client_phone,
      client_address: client.client_address ?? null,
      national_id: client.national_id ?? null,
      passport: client.passport ?? null,
      created_by: client.created_by ?? null,
      updated_by: client.updated_by ?? null,
      created_at: client.created_at,
      updated_at: client.updated_at,
    };
  }
}