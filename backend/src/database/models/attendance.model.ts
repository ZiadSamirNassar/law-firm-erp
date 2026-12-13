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
import { AttendanceStatus } from '../../utils/index.js';
import { User } from './user.model.js';

export interface AttendanceCreationAttributes {
  user_id: number;
  date: string;
  status?: AttendanceStatus;
  check_in_time?: string | null;
  check_out_time?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

/**
 * One row per (user_id, date).
 * PRESENT: check_in_time + coordinates are set, check_out_time is optional.
 * ABSENT: check_in_time, check_out_time, latitude and longitude are all NULL.
 */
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

  // Part of the composite unique index (user_id, date): one record per day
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
    type: DataType.ENUM(...Object.values(AttendanceStatus)),
    allowNull: false,
    defaultValue: AttendanceStatus.PRESENT,
  })
  declare status: AttendanceStatus;

  @Column({
    type: DataType.TIME,
    allowNull: true,
  })
  declare check_in_time: string | null;

  @Column({
    type: DataType.TIME,
    allowNull: true,
  })
  declare check_out_time: string | null;

  @Column({
    type: DataType.DECIMAL(10, 8),
    allowNull: true,
  })
  declare latitude: string | null;

  @Column({
    type: DataType.DECIMAL(11, 8),
    allowNull: true,
  })
  declare longitude: string | null;

  @BelongsTo(() => User)
  declare user?: User;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;
}