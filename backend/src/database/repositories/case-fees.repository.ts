import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { AttachableType } from '../../utils/enums.js';
import { Attachment } from '../models/attachment.model.js';
import { CaseFee, CaseFeeCreationAttributes } from '../models/case-fee.model.js';
import { archiveTimestamp } from './soft-delete.js';

export type UpdatableCaseFeeFields = Partial<
  Pick<CaseFee, 'fees_amount' | 'fees_date' | 'fees_description' | 'updated_by'>
>;

@Injectable()
export class CaseFeesRepository {
  constructor(
    @InjectModel(CaseFee) private readonly model: typeof CaseFee,
    @InjectModel(Attachment) private readonly attachmentModel: typeof Attachment,
  ) {}

  /** Finds a record by ID; `includeArchived` also returns a soft-deleted one. */
  async findById(id: number, includeArchived = false): Promise<CaseFee | null> {
    return this.model.findByPk(id, { paranoid: !includeArchived });
  }

  /** Lists the active records of a case. */
  async findByCaseId(case_id: number): Promise<CaseFee[]> {
    return this.model.findAll({
      where: { case_id },
      order: [['fees_date', 'ASC'], ['id', 'ASC']],
    });
  }

  /** Creates a record. The service must check that the parent case is active. */
  async create(data: CaseFeeCreationAttributes): Promise<CaseFee> {
    return this.model.create(data);
  }

  /** Updates an active record. Returns null if it does not exist. */
  async updateById(id: number, data: UpdatableCaseFeeFields): Promise<CaseFee | null> {
    const record = await this.model.findByPk(id);
    return record ? record.update(data) : null;
  }

  /** Soft-deletes a fee and its attachments atomically. Returns false if not found. */
  async archive(id: number, userId: number): Promise<boolean> {
    return this.model.sequelize!.transaction(async (transaction) => {
      const deleted_at = archiveTimestamp();
      // Static update: instance.update() silently ignores deleted_at.
      const [affected] = await this.model.update(
        { deleted_at, deleted_by: userId, updated_by: userId },
        { where: { id }, transaction, validate: false },
      );
      if (affected !== 1) return false;
      await this.attachmentModel.update(
        { deleted_at, updated_by: userId },
        { where: { attachable_type: AttachableType.FEE, attachable_id: id }, transaction },
      );
      return true;
    });
  }
}
