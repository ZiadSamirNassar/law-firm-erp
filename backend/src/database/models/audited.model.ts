import { Column, CreatedAt, DataType, DeletedAt, Model, UpdatedAt } from 'sequelize-typescript';

/** Attributes filled by the application when a litigation record is created. */
export interface AuditedCreationAttributes {
  created_by?: number | null;
  updated_by?: number | null;
}

const userRef = {
  type: DataType.INTEGER,
  allowNull: true,
  references: { model: 'users', key: 'id' },
  onDelete: 'SET NULL',
};

/** Shared id, audit and soft-delete columns of the litigation tables (DATABASE.md Section 0). */
export abstract class AuditedModel<TAttributes extends {}, TCreation extends {}> extends Model<
  TAttributes,
  TCreation
> {
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @Column(userRef)
  declare created_by: number | null;

  @Column(userRef)
  declare updated_by: number | null;

  @Column(userRef)
  declare deleted_by: number | null;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;

  @DeletedAt
  declare deleted_at: Date | null;
}
