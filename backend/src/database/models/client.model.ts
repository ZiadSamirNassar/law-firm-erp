import {
  Column,
  CreatedAt,
  DataType,
  DeletedAt,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';

export interface ClientCreationAttributes {
  client_name: string;
  client_phone: string;
  client_address?: string | null;
  national_id?: string | null;
  passport?: string | null;
  created_by?: number | null;
  updated_by?: number | null;
}

@Table({
  tableName: 'clients',
  timestamps: true,
  underscored: true,
  paranoid: true, // soft delete via deleted_at
  validate: {
    // DATABASE.md: national_id IS NOT NULL OR passport IS NOT NULL
    nationalIdOrPassportRequired(this: Client) {
      if (!this.national_id && !this.passport) {
        throw new Error('Either national_id or passport must be provided');
      }
    },
  },
})
export class Client extends Model<Client, ClientCreationAttributes> {
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare client_name: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare client_phone: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  declare client_address: string | null;

  // Plain UNIQUE: MySQL allows multiple NULL values in a unique index
  @Column({
    type: DataType.STRING,
    allowNull: true,
    unique: true,
  })
  declare national_id: string | null;

  @Column({
    type: DataType.STRING,
    allowNull: true,
    unique: true,
  })
  declare passport: string | null;

  @Column({ 
    type: DataType.INTEGER, 
    allowNull: true, 
    references: { model: 'users', key: 'id' }, 
    onDelete: 'SET NULL' 
  })
  declare created_by: number | null;

  @Column({ 
    type: DataType.INTEGER, 
    allowNull: true, 
    references: { model: 'users', key: 'id' }, 
    onDelete: 'SET NULL' 
  })
  declare updated_by: number | null;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;

  @DeletedAt
  declare deleted_at: Date | null;
}