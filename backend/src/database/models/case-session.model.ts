import { BelongsTo, Column, DataType, ForeignKey, Table } from 'sequelize-typescript';
import { AuditedCreationAttributes, AuditedModel } from './audited.model.js';
import { Case } from './case.model.js';
import type { Relation } from './relation.type.js';

export interface CaseSessionCreationAttributes extends AuditedCreationAttributes {
  case_id: number;
  session_date: string;
  session_time: string;
  session_status?: string | null;
  session_requirements?: string | null;
  session_decision?: string | null;
  session_notes?: string | null;
}

/** A court hearing. (case_id, session_date, session_time) is unique, archived rows included. */
@Table({ tableName: 'case_sessions', timestamps: true, underscored: true, paranoid: true })
export class CaseSession extends AuditedModel<CaseSession, CaseSessionCreationAttributes> {
  @ForeignKey(() => Case)
  @Column({ type: DataType.INTEGER, allowNull: false, onDelete: 'CASCADE' })
  declare case_id: number;

  @Column({ type: DataType.DATEONLY, allowNull: false })
  declare session_date: string;

  @Column({ type: DataType.TIME, allowNull: false })
  declare session_time: string;

  @Column({ type: DataType.STRING, allowNull: true })
  declare session_status: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare session_requirements: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare session_decision: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare session_notes: string | null;

  @BelongsTo(() => Case)
  declare case?: Relation<Case>;
}
