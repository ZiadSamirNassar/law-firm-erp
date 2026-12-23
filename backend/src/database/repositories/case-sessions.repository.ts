import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CaseSession, CaseSessionCreationAttributes } from '../models/case-session.model.js';
import { archiveTimestamp } from './soft-delete.js';

export type UpdatableCaseSessionFields = Partial<
  Pick<CaseSession, 
    | 'session_date'
    | 'session_time'
    | 'session_status'
    | 'session_requirements'
    | 'session_decision'
    | 'session_notes'
    | 'updated_by'>
>;

@Injectable()
export class CaseSessionsRepository {
  constructor(@InjectModel(CaseSession) private readonly model: typeof CaseSession) {}

  /** Finds a record by ID; `includeArchived` also returns a soft-deleted one. */
  async findById(id: number, includeArchived = false): Promise<CaseSession | null> {
    return this.model.findByPk(id, { paranoid: !includeArchived });
  }

  /** Lists the active records of a case. */
  async findByCaseId(case_id: number): Promise<CaseSession[]> {
    return this.model.findAll({
      where: { case_id },
      order: [['session_date', 'ASC'], ['session_time', 'ASC']],
    });
  }

  /** Creates a record. The service must check that the parent case is active. */
  async create(data: CaseSessionCreationAttributes): Promise<CaseSession> {
    return this.model.create(data);
  }

  /** Updates an active record. Returns null if it does not exist. */
  async updateById(id: number, data: UpdatableCaseSessionFields): Promise<CaseSession | null> {
    const record = await this.model.findByPk(id);
    return record ? record.update(data) : null;
  }

  /** Soft-deletes one record and records who did it. Returns false if not found. */
  async archive(id: number, userId: number): Promise<boolean> {
    // Static update: instance.update() silently ignores deleted_at.
    const [affected] = await this.model.update(
      { deleted_at: archiveTimestamp(), deleted_by: userId, updated_by: userId },
      { where: { id }, validate: false },
    );
    return affected === 1;
  }

  /** Finds the session of a case at a date and time; `includeArchived` also matches soft-deleted ones. */
  async findBySlot(
    case_id: number,
    session_date: string,
    session_time: string,
    includeArchived = false,
  ): Promise<CaseSession | null> {
    return this.model.findOne({
      where: { case_id, session_date, session_time },
      paranoid: !includeArchived,
    });
  }

  /** Restores an individually archived session. The service must check that the case is active. */
  async restore(session: CaseSession, userId: number): Promise<CaseSession> {
    await session.restore();
    return session.update({ deleted_by: null, updated_by: userId });
  }
}
