import { BelongsTo, Column, DataType, ForeignKey, Table } from 'sequelize-typescript';
import { AuditedCreationAttributes, AuditedModel } from './audited.model.js';
import { Case } from './case.model.js';
import type { Relation } from './relation.type.js';

export interface CaseOpponentCreationAttributes extends AuditedCreationAttributes {
  case_id: number;
  opponent_name: string;
  opponent_state?: string | null;
}

/** An opponent of a case, stored as plain text (not a registered client). */
@Table({ tableName: 'case_opponents', timestamps: true, underscored: true, paranoid: true })
export class CaseOpponent extends AuditedModel<CaseOpponent, CaseOpponentCreationAttributes> {
  @ForeignKey(() => Case)
  @Column({ type: DataType.INTEGER, allowNull: false, onDelete: 'CASCADE' })
  declare case_id: number;

  @Column({ type: DataType.STRING, allowNull: false })
  declare opponent_name: string;

  @Column({ type: DataType.STRING, allowNull: true })
  declare opponent_state: string | null;

  @BelongsTo(() => Case)
  declare case?: Relation<Case>;
}
