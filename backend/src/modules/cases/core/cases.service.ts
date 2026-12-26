import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { UniqueConstraintError } from 'sequelize';
import type { AuthUser, PaginatedResult } from '../../../common/index.js';
import { Case, CasesRepository, ClientsRepository } from '../../../database/index.js';
import { buildPagination, UserRole } from '../../../utils/index.js';
import { assertUniqueClients, toClientData, toOpponentData } from '../parties/party-rules.js';
import { toCaseRecord, type CaseRecord } from './case.mapper.js';
import type { CreateCaseDto, SearchCasesQueryDto, UpdateCaseDto } from './dto/index.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 15;

@Injectable()
export class CasesService {
  constructor(
    private readonly casesRepository: CasesRepository,
    private readonly clientsRepository: ClientsRepository,
  ) {}

  /**
   * Creates a case with its clients and opponents.
   *
   * Process: validates each client (XOR, no duplicates, registered clients must be active), rejects a used
   * (case_number, case_date, court) including archived cases, then inserts everything in one transaction.
   *
   * @param dto - Case fields, `clients` (at least one) and optional `opponents`.
   * @param user - Authenticated user, stored as created_by / updated_by.
   * @returns `{ message, case }`.
   * @throws BadRequestException - Party rules violated, or unknown/archived client_id.
   * @throws ConflictException - The identity triple is already used.
   */
  async create(dto: CreateCaseDto, user: AuthUser): Promise<{ message: string; case: CaseRecord }> {
    const { clients, opponents = [], ...fields } = dto;
    const clientData = clients.map(toClientData);
    assertUniqueClients(clientData.map((c) => c.client_id));

    const ids = clientData.flatMap((c) => (c.client_id === null ? [] : [c.client_id]));
    if (ids.length && (await this.clientsRepository.findByIds(ids)).length !== ids.length) {
      throw new BadRequestException('One or more client_id values are unknown or archived');
    }
    await this.assertIdentityFree(fields.case_number, fields.case_date, fields.court);

    let id: number;
    try {
      id = await this.casesRepository.createWithParties(
        { ...fields, created_by: user.id, updated_by: user.id },
        clientData,
        opponents.map(toOpponentData),
      );
    } catch (error) {
      throw this.mapDuplicate(error);
    }
    return { message: 'Case created successfully', case: await this.findOne(id) };
  }

  /**
   * Lists cases with their parties, newest first.
   *
   * Process: blocks the archived list for non-admins, applies defaults (page 1, limit 15) and filters.
   *
   * @param query - `{ q?, court?, case_type?, case_date?, client_id?, archived?, page?, limit? }`.
   * @param user - Authenticated user (role check for `archived`).
   * @returns `{ items, pagination }`.
   * @throws ForbiddenException - `archived=true` requested by a non-admin.
   */
  async search(query: SearchCasesQueryDto, user: AuthUser): Promise<PaginatedResult<CaseRecord>> {
    if (query.archived && user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only an admin can list archived cases');
    }
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const { rows, count } = await this.casesRepository.search(query, limit, (page - 1) * limit);
    return { items: rows.map(toCaseRecord), pagination: buildPagination(page, limit, count) };
  }

  /**
   * Returns one active case with its parties (archived clients are still shown).
   *
   * @param id - Case ID.
   * @returns The case record.
   * @throws NotFoundException - Case not found or archived.
   */
  async findOne(id: number): Promise<CaseRecord> {
    const found = await this.casesRepository.findByIdWithDetails(id);
    if (!found) throw new NotFoundException(`Case #${id} not found`);
    return toCaseRecord(found);
  }

  /**
   * Updates case fields (not parties).
   *
   * Process: loads the case, re-checks uniqueness when the identity changes, saves only the sent fields.
   *
   * @param id - Case ID.
   * @param dto - Any subset of the case fields.
   * @param user - Authenticated user, stored as updated_by.
   * @returns `{ message, case }`.
   * @throws NotFoundException - Case not found or archived.
   * @throws ConflictException - The new identity triple is already used.
   */
  async update(id: number, dto: UpdateCaseDto, user: AuthUser): Promise<{ message: string; case: CaseRecord }> {
    const existing = await this.casesRepository.findById(id);
    if (!existing) throw new NotFoundException(`Case #${id} not found`);

    await this.assertIdentityFree(
      dto.case_number ?? existing.case_number,
      dto.case_date ?? existing.case_date,
      dto.court ?? existing.court,
      id,
    );
    try {
      const updated = await this.casesRepository.updateById(id, { ...dto, updated_by: user.id });
      if (!updated) throw new NotFoundException(`Case #${id} not found`);
    } catch (error) {
      throw this.mapDuplicate(error);
    }
    return { message: 'Case updated successfully', case: await this.findOne(id) };
  }

  /**
   * Archives a case. The repository cascades to its linked records in one transaction.
   *
   * @param id - Case ID.
   * @param user - Authenticated admin, stored as deleted_by.
   * @returns `{ message }`.
   * @throws NotFoundException - Case not found or already archived.
   */
  async archive(id: number, user: AuthUser): Promise<{ message: string }> {
    if (!(await this.casesRepository.archive(id, user.id))) {
      throw new NotFoundException(`Case #${id} not found`);
    }
    return { message: 'Case archived successfully' };
  }

  /**
   * Restores an archived case with exactly the records archived together with it.
   *
   * @param id - Case ID.
   * @param user - Authenticated admin, stored as updated_by.
   * @returns `{ message, case }`.
   * @throws NotFoundException - No case with this ID.
   * @throws ConflictException - The case is not archived.
   */
  async restore(id: number, user: AuthUser): Promise<{ message: string; case: CaseRecord }> {
    const found = await this.casesRepository.findById(id, true);
    if (!found) throw new NotFoundException(`Case #${id} not found`);
    if (!(await this.casesRepository.restore(id, user.id))) {
      throw new ConflictException('This case is not archived');
    }
    return { message: 'Case restored successfully', case: await this.findOne(id) };
  }

  /**
   * Ensures no OTHER case (active or archived) uses the identity triple.
   *
   * @param case_number - Court case number.
   * @param case_date - Case year text.
   * @param court - Court name.
   * @param ownId - ID of the case being updated, ignored in the check.
   * @returns Resolves when the triple is free.
   * @throws ConflictException - Used by an active or archived case.
   */
  private async assertIdentityFree(case_number: string, case_date: string, court: string, ownId?: number): Promise<void> {
    const other: Case | null = await this.casesRepository.findByIdentity(case_number, case_date, court, true);
    if (!other || other.id === ownId) return;
    throw new ConflictException(
      other.deleted_at
        ? `An archived case (#${other.id}) has the same number, date and court. Restore it instead`
        : 'A case with the same number, date and court already exists',
    );
  }

  /**
   * Maps a unique-index race to 409 and passes other errors through.
   *
   * @param error - Error thrown by the repository.
   * @returns The exception to throw.
   * @throws Nothing.
   */
  private mapDuplicate(error: unknown): unknown {
    return error instanceof UniqueConstraintError
      ? new ConflictException('A case with the same number, date and court already exists')
      : error;
  }
}
