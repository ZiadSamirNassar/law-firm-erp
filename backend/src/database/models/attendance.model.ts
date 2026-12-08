import {
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  ForeignKey,
  Index,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import { User } from './user.model.js';

export interface AttendanceCreationAttributes {
  user_id: number;
  date: string;
  check_in_time: string;
  latitude: number;
  longitude: number;
}

@Table({
  tableName: 'attendances',
  timestamps: true,
  underscored: true,
})
export class Attendance extends Model<Attendance, AttendanceCreationAttributes> {
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  declare id: number;

  // Part of the composite unique index (user_id, date): one check-in per day
  @Index({ name: 'attendances_user_id_date_unique', unique: true })
  @ForeignKey(() => User)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    onDelete: 'CASCADE',
  })
  declare user_id: number;

  @Index({ name: 'attendances_user_id_date_unique', unique: true })
  @Column({
    type: DataType.DATEONLY,
    allowNull: false,
  })
  declare date: string;

  @Column({
    type: DataType.TIME,
    allowNull: false,
  })
  declare check_in_time: string;

  @Column({
    type: DataType.DECIMAL(10, 8),
    allowNull: false,
  })
  declare latitude: string;

  @Column({
    type: DataType.DECIMAL(11, 8),
    allowNull: false,
  })
  declare longitude: string;

  @BelongsTo(() => User)
  declare user?: User;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;
}