import {
  Column,
  CreatedAt,
  DataType,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';

export interface TelegramLinkTokenCreationAttributes {
  user_id: number;
  token_hash: string;
  expires_at: Date;
  used_at?: Date | null;
}

/** Short-lived, single-use token that links a Telegram chat to a user. Only the SHA-256 hash is stored. */
@Table({
  tableName: 'telegram_link_tokens',
  timestamps: true,
  underscored: true,
})
export class TelegramLinkToken extends Model<
  TelegramLinkToken,
  TelegramLinkTokenCreationAttributes
> {
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  declare id: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    references: { model: 'users', key: 'id' },
    onDelete: 'CASCADE',
  })
  declare user_id: number;

  @Column({ type: DataType.STRING(64), allowNull: false, unique: true })
  declare token_hash: string;

  @Column({ type: DataType.DATE, allowNull: false })
  declare expires_at: Date;

  @Column({ type: DataType.DATE, allowNull: true })
  declare used_at: Date | null;

  @CreatedAt
  declare created_at: Date;

  @UpdatedAt
  declare updated_at: Date;
}