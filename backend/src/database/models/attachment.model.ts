import {
  Column,
  CreatedAt,
  DataType,
  Index,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import { AttachableType } from '../../utils/index.js';

@Table({
  tableName: 'attachments',
  timestamps: true,
  underscored: true,
})
export class Attachment extends Model<Attachment> {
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

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;
}