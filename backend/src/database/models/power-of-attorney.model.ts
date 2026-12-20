import {
  Column, CreatedAt, DataType, DeletedAt, HasMany, Model, Table, UpdatedAt,
} from 'sequelize-typescript';
import { PoaClient } from './poa-client.model.js';

export interface PowerOfAttorneyCreationAttributes {
  power_number: string;
  power_letter: string;
  power_date: string;
  created_by?: number | null;
  updated_by?: number | null;
}

/** Unique index (power_letter, power_number, power_date) lives in the SQL migration. */
@Table({ tableName: 'power_of_attorneys', timestamps: true, underscored: true, paranoid: true })
export class PowerOfAttorney extends Model<PowerOfAttorney, PowerOfAttorneyCreationAttributes> {
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @Column({ type: DataType.STRING, allowNull: false })
  declare power_number: string;

  @Column({ type: DataType.STRING, allowNull: false })
  declare power_letter: string;

  @Column({ type: DataType.DATEONLY, allowNull: false })
  declare power_date: string;

  @Column({ type: DataType.INTEGER, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' })
  declare created_by: number | null;

  @Column({ type: DataType.INTEGER, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' })
  declare updated_by: number | null;

  @HasMany(() => PoaClient)
  declare parties?: PoaClient[];

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;

  @DeletedAt
  declare deleted_at: Date | null;
}