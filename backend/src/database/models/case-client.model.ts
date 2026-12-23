import { BelongsTo, Column, DataType, ForeignKey, Table } from 'sequelize-typescript';
import { AuditedCreationAttributes, AuditedModel } from './audited.model.js';
import { Case } from './case.model.js';
import { Client } from './client.model.js';
import type { Relation } from './relation.type.js';

export interface CaseClientCreationAttributes extends AuditedCreationAttributes {
  case_id: number;
  client_id?: number | null;
  guest_client_name?: string | null;
  client_state: string;
}

/** A client side party of a case: exactly one of client_id / guest_client_name. */
@Table({
  tableName: 'case_clients',
  timestamps: true,
  underscored: true,
  paranoid: true,
  validate: {
    exactlyOneParty(this: CaseClient) {
      const hasClient = this.client_id !== null && this.client_id !== undefined;
      const hasGuest = !!this.guest_client_name;
      if (hasClient === hasGuest) {
        throw new Error('Exactly one of client_id or guest_client_name must be provided');
      }
    },
  },
})
export class CaseClient extends AuditedModel<CaseClient, CaseClientCreationAttributes> {
  @ForeignKey(() => Case)
  @Column({ type: DataType.INTEGER, allowNull: false, onDelete: 'CASCADE' })
  declare case_id: number;

  @ForeignKey(() => Client)
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare client_id: number | null;

  @Column({ type: DataType.STRING, allowNull: true })
  declare guest_client_name: string | null;

  @Column({ type: DataType.STRING, allowNull: false })
  declare client_state: string;

  @BelongsTo(() => Case)
  declare case?: Relation<Case>;

  @BelongsTo(() => Client)
  declare client?: Relation<Client>;
}
