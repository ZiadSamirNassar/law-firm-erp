import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { UniqueConstraintError } from 'sequelize';
import type { AuthUser } from '../../../common/index.js';
import { CaseSession, CaseSessionsRepository, CasesRepository } from '../../../database/index.js';
import type { CreateCaseSessionDto, UpdateCaseSessionDto } from './dto/index.js';

const SLOT_TAKEN = 'A session already exists for this case at the same date and time';

@Injectable()
export class CaseSessionsService {
  constructor(
    private readonly sessionsRepository: CaseSessionsRepository,
    private readonly casesRepository: CasesRepository,
  ) {}

  /**
   * Creates a session for an active case.
   *
   * Process: checks the case, normalizes the time to HH:mm:ss, rejects a used slot
   * (archived sessions included), then inserts with created_by / updated_by.
   *
   * @param caseId - `number`, parent case ID.
   * @param dto - `CreateCaseSessionDto`, session fields.
   * @param user - `AuthUser`, the caller.
   * @returns `Promise<{ message: string; session: CaseSession }>`.
   * @throws NotFoundException - Case not found.
   * @throws ConflictException - Case archived, or slot already used.
   */
  async create(caseId: number, dto: CreateCaseSessionDto, user: AuthUser) {
    await this.assertActiveCase(caseId);
    const session_time = this.normalizeTime(dto.session_time);
    await this.assertSlotFree(caseId, dto.session_date, session_time);
    const session = await this.mapSlotRace(() =>
      this.sessionsRepository.create({
        ...dto,
        session_time,
        case_id: caseId,
        created_by: user.id,
        updated_by: user.id,
      }),
    );
    return { message: 'Session created successfully', session };
  }

  /**
   * Lists the active sessions of a case, oldest first.
   *
   * @param caseId - `number`, parent case ID.
   * @returns `Promise<CaseSession[]>`.
   * @throws NotFoundException - Case not found.
   * @throws ConflictException - Case archived.
   */
  async findAll(caseId: number): Promise<CaseSession[]> {
    await this.assertActiveCase(caseId);
    return this.sessionsRepository.findByCaseId(caseId);
  }

  /**
   * Returns one active session of a case.
   *
   * @param caseId - `number`, parent case ID.
   * @param id - `number`, session ID.
   * @returns `Promise<CaseSession>`.
   * @throws NotFoundException - Case or session not found, or session belongs to another case.
   * @throws ConflictException - Case archived.
   */
  async findOne(caseId: number, id: number): Promise<CaseSession> {
    await this.assertActiveCase(caseId);
    return this.getSessionOrFail(caseId, id);
  }

  /**
   * Updates a session.
   *
   * Process: loads the session, drops omitted fields, re-checks the slot only when
   * the date or time changes, then saves with updated_by.
   *
   * @param caseId - `number`, parent case ID.
   * @param id - `number`, session ID.
   * @param dto - `UpdateCaseSessionDto`, any subset of fields (`null` clears text fields).
   * @param user - `AuthUser`, the caller.
   * @returns `Promise<{ message: string; session: CaseSession }>`.
   * @throws NotFoundException - Case or session not found.
   * @throws ConflictException - Case archived, or slot already used.
   */
  async update(caseId: number, id: number, dto: UpdateCaseSessionDto, user: AuthUser) {
    const current = await this.findOne(caseId, id);
    // Omitted DTO fields exist as `undefined` (class fields); they must not reach the model.
    const changes = Object.fromEntries(Object.entries(dto).filter(([, v]) => v !== undefined));
    if (dto.session_time !== undefined) changes.session_time = this.normalizeTime(dto.session_time);

    const date = dto.session_date ?? current.session_date;
    const time = this.normalizeTime(dto.session_time ?? current.session_time);
    if (date !== current.session_date || time !== this.normalizeTime(current.session_time)) {
      await this.assertSlotFree(caseId, date, time, id);
    }

    const session = await this.mapSlotRace(() =>
      this.sessionsRepository.updateById(id, { ...changes, updated_by: user.id }),
    );
    if (!session) throw new NotFoundException(`Session #${id} not found`);
    return { message: 'Session updated successfully', session };
  }

  /**
   * Soft-deletes one session and records deleted_by. Its slot stays reserved.
   *
   * @param caseId - `number`, parent case ID.
   * @param id - `number`, session ID.
   * @param user - `AuthUser`, the caller.
   * @returns `Promise<{ message: string }>`.
   * @throws NotFoundException - Case or session not found.
   * @throws ConflictException - Case archived.
   */
  async archive(caseId: number, id: number, user: AuthUser) {
    await this.findOne(caseId, id);
    if (!(await this.sessionsRepository.archive(id, user.id))) {
      throw new NotFoundException(`Session #${id} not found`);
    }
    return { message: 'Session archived successfully' };
  }

  /**
   * Restores an individually archived session of an active case.
   *
   * @param caseId - `number`, parent case ID.
   * @param id - `number`, session ID.
   * @param user - `AuthUser`, the caller.
   * @returns `Promise<{ message: string; session: CaseSession }>`.
   * @throws NotFoundException - Case or session not found.
   * @throws ConflictException - Case archived, or session is not archived.
   */
  async restore(caseId: number, id: number, user: AuthUser) {
    await this.assertActiveCase(caseId);
    const found = await this.getSessionOrFail(caseId, id, true);
    if (!found.deleted_at) throw new ConflictException(`Session #${id} is not archived`);
    const session = await this.sessionsRepository.restore(found, user.id);
    return { message: 'Session restored successfully', session };
  }

  /**
   * Ensures the parent case exists and is not archived.
   *
   * @param caseId - `number`, case ID.
   * @returns `Promise<void>`.
   * @throws NotFoundException - Case not found.
   * @throws ConflictException - Case archived.
   */
  private async assertActiveCase(caseId: number): Promise<void> {
    const found = await this.casesRepository.findById(caseId, true);
    if (!found) throw new NotFoundException(`Case #${caseId} not found`);
    if (found.deleted_at) throw new ConflictException(`Case #${caseId} is archived`);
  }

  /**
   * Loads a session and checks it belongs to the case.
   *
   * @param caseId - `number`, parent case ID.
   * @param id - `number`, session ID.
   * @param includeArchived - `boolean`, also return a soft-deleted session.
   * @returns `Promise<CaseSession>`.
   * @throws NotFoundException - Not found under this case.
   */
  private async getSessionOrFail(caseId: number, id: number, includeArchived = false): Promise<CaseSession> {
    const session = await this.sessionsRepository.findById(id, includeArchived);
    if (!session || session.case_id !== caseId) throw new NotFoundException(`Session #${id} not found`);
    return session;
  }

  /**
   * Enforces uq_case_sessions_slot before writing, archived rows included.
   *
   * @param caseId - `number`, case ID.
   * @param date - `string`, YYYY-MM-DD.
   * @param time - `string`, HH:mm:ss.
   * @param ignoreId - `number | undefined`, session being updated.
   * @returns `Promise<void>`.
   * @throws ConflictException - Slot used by another session.
   */
  private async assertSlotFree(caseId: number, date: string, time: string, ignoreId?: number): Promise<void> {
    const other = await this.sessionsRepository.findBySlot(caseId, date, time, true);
    if (!other || other.id === ignoreId) return;
    throw new ConflictException(
      other.deleted_at ? `${SLOT_TAKEN} (archived session #${other.id}, restore it instead)` : SLOT_TAKEN,
    );
  }

  /**
   * Runs a write and maps a unique-index race to 409.
   *
   * @param write - `() => Promise<T>`, the database write.
   * @returns `Promise<T>`, the write result.
   * @throws ConflictException - The unique index rejected the row.
   */
  private async mapSlotRace<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (error instanceof UniqueConstraintError) throw new ConflictException(SLOT_TAKEN);
      throw error;
    }
  }

  /**
   * Pads HH:mm to HH:mm:ss so values compare equal to MySQL TIME.
   *
   * @param time - `string`, validated time.
   * @returns `string`, HH:mm:ss.
   * @throws Nothing.
   */
  private normalizeTime(time: string): string {
    return time.length === 5 ? `${time}:00` : time;
  }
}
