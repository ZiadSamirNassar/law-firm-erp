import {
  BelongsTo, Column, CreatedAt, DataType, ForeignKey, Model, Table, UpdatedAt,
} from 'sequelize-typescript';
import { Client } from './client.model.js';
import { PowerOfAttorney } from './power-of-attorney.model.js';

export interface PoaClientCreationAttributes {
  poa_id: number;
  client_id?: number | null;
  guest_client_name?: string | null;
}

/** One party of a POA: exactly one of client_id / guest_client_name. */
@Table({
  tableName: 'poa_clients',
  timestamps: true,
  underscored: true,
  validate: {
    exactlyOneParty(this: PoaClient) {
      const hasClient = this.client_id !== null && this.client_id !== undefined;
      const hasGuest = !!this.guest_client_name;
      if (hasClient === hasGuest) {
        throw new Error('Exactly one of client_id or guest_client_name must be provided');
      }
    },
  },
})
export class PoaClient extends Model<PoaClient, PoaClientCreationAttributes> {
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @ForeignKey(() => PowerOfAttorney)
  @Column({ type: DataType.INTEGER, allowNull: false, onDelete: 'CASCADE' })
  declare poa_id: number;

  @ForeignKey(() => Client)
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare client_id: number | null;

  @Column({ type: DataType.STRING, allowNull: true })
  declare guest_client_name: string | null;

  @BelongsTo(() => PowerOfAttorney)
  declare poa?: PowerOfAttorney;

  @BelongsTo(() => Client)
  declare client?: Client;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;
}