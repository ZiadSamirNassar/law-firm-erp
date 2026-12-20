import {
  Column,
  CreatedAt,
  DataType,
  DeletedAt,
  Index,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import { AttachableType } from '../../utils/index.js';

export interface AttachmentCreationAttributes {
  document_name: string;
  file_path: string;
  attachable_type: AttachableType;
  attachable_id: number;
  created_by?: number | null;
  updated_by?: number | null;
}

@Table({
  tableName: 'attachments',
  timestamps: true,
  underscored: true,
})
export class Attachment extends Model<Attachment, AttachmentCreationAttributes> {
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
  declare document_name: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare file_path: string;

  // Polymorphic link: no real FK, the service layer must verify the parent exists
  @Index({ name: 'attachments_attachable_idx' })
  @Column({
    type: DataType.ENUM(...Object.values(AttachableType)),
    allowNull: false,
  })
  declare attachable_type: AttachableType;

  @Index({ name: 'attachments_attachable_idx' })
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare attachable_id: number;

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
