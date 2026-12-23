import { BelongsTo, Column, DataType, ForeignKey, Table } from 'sequelize-typescript';
import { AuditedCreationAttributes, AuditedModel } from './audited.model.js';
import { Case } from './case.model.js';
import type { Relation } from './relation.type.js';

export interface CaseFeeCreationAttributes extends AuditedCreationAttributes {
  case_id: number;
  fees_amount: number | string;
  fees_date: string;
  fees_description?: string | null;
}

/** An invoice of a case (fees_amount > 0). */
@Table({ tableName: 'case_fees', timestamps: true, underscored: true, paranoid: true })
export class CaseFee extends AuditedModel<CaseFee, CaseFeeCreationAttributes> {
  @ForeignKey(() => Case)
  @Column({ type: DataType.INTEGER, allowNull: false, onDelete: 'CASCADE' })
  declare case_id: number;

  /** Returned by MySQL as a string to keep decimal precision. */
  @Column({ type: DataType.DECIMAL(10, 2), allowNull: false, validate: { min: 0.01 } })
  declare fees_amount: string;

  @Column({ type: DataType.DATEONLY, allowNull: false })
  declare fees_date: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare fees_description: string | null;

  @BelongsTo(() => Case)
  declare case?: Relation<Case>;
}
