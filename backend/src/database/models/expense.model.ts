import { Column, DataType, Index, Table } from 'sequelize-typescript';
import { ExpenseEntityType } from '../../utils/enums.js';
import { AuditedCreationAttributes, AuditedModel } from './audited.model.js';

export interface ExpenseCreationAttributes extends AuditedCreationAttributes {
  entity_type: ExpenseEntityType;
  entity_id?: number | null;
  amount: number | string;
  expense_date: string;
  category?: string | null;
  description?: string | null;
}

/**
 * An expense of a case (or, in Phase 2, a company). The link is polymorphic: there is no DB FK,
 * so the service must check that the parent exists and is active.
 */
@Table({ tableName: 'expenses', timestamps: true, underscored: true, paranoid: true })
export class Expense extends AuditedModel<Expense, ExpenseCreationAttributes> {
  @Index({ name: 'idx_expenses_entity' })
  @Column({ type: DataType.ENUM(...Object.values(ExpenseEntityType)), allowNull: false })
  declare entity_type: ExpenseEntityType;

  @Index({ name: 'idx_expenses_entity' })
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare entity_id: number | null;

  /** Returned by MySQL as a string to keep decimal precision. */
  @Column({ type: DataType.DECIMAL(12, 2), allowNull: false, validate: { min: 0.01 } })
  declare amount: string;

  @Index({ name: 'idx_expenses_expense_date' })
  @Column({ type: DataType.DATEONLY, allowNull: false })
  declare expense_date: string;

  @Column({ type: DataType.STRING, allowNull: true })
  declare category: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare description: string | null;
}
