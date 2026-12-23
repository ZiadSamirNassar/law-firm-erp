import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CaseOpponent, CaseOpponentCreationAttributes } from '../models/case-opponent.model.js';
import { archiveTimestamp } from './soft-delete.js';

export type UpdatableCaseOpponentFields = Partial<
  Pick<CaseOpponent, 'opponent_name' | 'opponent_state' | 'updated_by'>
>;

@Injectable()
export class CaseOpponentsRepository {
  constructor(@InjectModel(CaseOpponent) private readonly model: typeof CaseOpponent) {}

  /** Finds a record by ID; `includeArchived` also returns a soft-deleted one. */
  async findById(id: number, includeArchived = false): Promise<CaseOpponent | null> {
    return this.model.findByPk(id, { paranoid: !includeArchived });
  }

  /** Lists the active records of a case. */
  async findByCaseId(case_id: number): Promise<CaseOpponent[]> {
    return this.model.findAll({
      where: { case_id },
      order: [['id', 'ASC']],
    });
  }

  /** Creates a record. The service must check that the parent case is active. */
  async create(data: CaseOpponentCreationAttributes): Promise<CaseOpponent> {
    return this.model.create(data);
  }

  /** Updates an active record. Returns null if it does not exist. */
  async updateById(id: number, data: UpdatableCaseOpponentFields): Promise<CaseOpponent | null> {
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
}
