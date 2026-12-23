import { Column, DataType, HasMany, Index, Table } from 'sequelize-typescript';
import { AuditedCreationAttributes, AuditedModel } from './audited.model.js';
import { CaseClient } from './case-client.model.js';
import { CaseFee } from './case-fee.model.js';
import { CaseOpponent } from './case-opponent.model.js';
import { CaseSession } from './case-session.model.js';

export interface CaseCreationAttributes extends AuditedCreationAttributes {
  case_number: string;
  case_date: string;
  case_type: string;
  court: string;
  case_subject?: string | null;
}

/** A court case. (case_number, case_date, court) is unique, archived cases included. */
@Table({ tableName: 'cases', timestamps: true, underscored: true, paranoid: true })
export class Case extends AuditedModel<Case, CaseCreationAttributes> {
  @Index({ name: 'uq_cases_number_date_court', unique: true })
  @Column({ type: DataType.STRING, allowNull: false })
  declare case_number: string;

  /** Case year as free text, e.g. '2025/م'. */
  @Index({ name: 'uq_cases_number_date_court', unique: true })
  @Column({ type: DataType.STRING, allowNull: false })
  declare case_date: string;

  @Column({ type: DataType.STRING, allowNull: false })
  declare case_type: string;

  @Index({ name: 'uq_cases_number_date_court', unique: true })
  @Column({ type: DataType.STRING, allowNull: false })
  declare court: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare case_subject: string | null;

  @HasMany(() => CaseClient)
  declare clients?: CaseClient[];

  @HasMany(() => CaseOpponent)
  declare opponents?: CaseOpponent[];

  @HasMany(() => CaseSession)
  declare sessions?: CaseSession[];

  @HasMany(() => CaseFee)
  declare fees?: CaseFee[];
}
