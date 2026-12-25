import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { AttachableType, ExpenseEntityType } from '../../utils/enums.js';
import { Attachment } from '../models/attachment.model.js';
import { Expense, ExpenseCreationAttributes } from '../models/expense.model.js';
import { archiveTimestamp } from './soft-delete.js';

/** The parent of an expense cannot be changed after creation. */
export type UpdatableExpenseFields = Partial<
  Pick<Expense, 'amount' | 'expense_date' | 'category' | 'description' | 'updated_by'>
>;

@Injectable()
export class ExpensesRepository {
  constructor(
    @InjectModel(Expense) private readonly model: typeof Expense,
    @InjectModel(Attachment) private readonly attachmentModel: typeof Attachment,
  ) {}

  /** Finds an expense by ID; `includeArchived` also returns a soft-deleted one. */
  async findById(id: number, includeArchived = false): Promise<Expense | null> {
    return this.model.findByPk(id, { paranoid: !includeArchived });
  }

  /** Paginated active expenses of one parent, newest expense_date first. */
  async findPageByEntity(
    entity_type: ExpenseEntityType,
    entity_id: number,
    limit: number,
    offset: number,
  ): Promise<{ rows: Expense[]; count: number }> {
    return this.model.findAndCountAll({
      where: { entity_type, entity_id },
      order: [['expense_date', 'DESC'], ['id', 'DESC']],
      limit,
      offset,
    });
  }

  /** Creates an expense. The service must check that the parent exists and is active. */
  async create(data: ExpenseCreationAttributes): Promise<Expense> {
    return this.model.create(data);
  }

  /** Updates an active expense. Returns null if it does not exist. */
  async updateById(id: number, data: UpdatableExpenseFields): Promise<Expense | null> {
    const record = await this.model.findByPk(id);
    return record ? record.update(data) : null;
  }

  /** Soft-deletes an expense and its attachments atomically. Returns false if not found. */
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
        { where: { attachable_type: AttachableType.EXPENSE, attachable_id: id }, transaction },
      );
      return true;
    });
  }
}
