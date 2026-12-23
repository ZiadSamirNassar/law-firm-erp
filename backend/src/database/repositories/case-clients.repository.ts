import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Client } from '../models/client.model.js';
import { CaseClient, CaseClientCreationAttributes } from '../models/case-client.model.js';
import { archiveTimestamp } from './soft-delete.js';

export type UpdatableCaseClientFields = Partial<
  Pick<CaseClient, 'client_id' | 'guest_client_name' | 'client_state' | 'updated_by'>
>;

@Injectable()
export class CaseClientsRepository {
  constructor(@InjectModel(CaseClient) private readonly model: typeof CaseClient) {}

  /** Finds a record by ID; `includeArchived` also returns a soft-deleted one. */
  async findById(id: number, includeArchived = false): Promise<CaseClient | null> {
    return this.model.findByPk(id, { paranoid: !includeArchived });
  }

  /** Lists the active records of a case. */
  async findByCaseId(case_id: number): Promise<CaseClient[]> {
    return this.model.findAll({
      where: { case_id },
      include: [{ model: Client, paranoid: false, attributes: ['id', 'client_name', 'client_phone'] }],
      order: [['id', 'ASC']],
    });
  }

  /** Finds the active link of a registered client in a case (used to block duplicates). */
  async findByCaseAndClient(case_id: number, client_id: number): Promise<CaseClient | null> {
    return this.model.findOne({ where: { case_id, client_id } });
  }

  /** Counts active clients of a case (a case must keep at least one). */
  async countByCaseId(case_id: number): Promise<number> {
    return this.model.count({ where: { case_id } });
  }

  /** Creates a record. The service must check that the parent case is active. */
  async create(data: CaseClientCreationAttributes): Promise<CaseClient> {
    return this.model.create(data);
  }

  /** Updates an active record. Returns null if it does not exist. */
  async updateById(id: number, data: UpdatableCaseClientFields): Promise<CaseClient | null> {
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
