import {
    Column,
    CreatedAt,
    DataType,
    Model,
    Table,
    UpdatedAt
} from "sequelize-typescript";
import { UserRole } from "../../utils/enums.js";

export interface UserCreationAttributes {
  name: string;
  user_name: string;
  password: string;
  role: UserRole;
  is_active: boolean;
  telegram_chat_id?: string | null;
}

@Table({
  tableName: 'users',
  timestamps: true,
  underscored: true,
})
export class User extends Model<User, UserCreationAttributes> {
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
  declare name: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
    unique: true, // يفضل نمنع تكرار اسم المستخدم عند تسجيل الدخول
  })
  declare user_name: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare password: string;

  @Column({
    type: DataType.ENUM(...Object.values(UserRole)),
    allowNull: false,
  })
  declare role: UserRole;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  })
  declare is_active: boolean;

  @Column({
    type: DataType.STRING,
    allowNull: true,
    unique: true,
  })
  declare telegram_chat_id: string | null;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;
}