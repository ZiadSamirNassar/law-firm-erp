import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { TelegramLinkToken } from '../models/telegram-link-token.model.js';

@Injectable()
export class TelegramLinkTokensRepository {
  constructor(
    @InjectModel(TelegramLinkToken)
    private readonly tokenModel: typeof TelegramLinkToken,
  ) {}

  /** Creates a new link token record (hash only). */
  async create(data: {
    user_id: number;
    token_hash: string;
    expires_at: Date;
  }): Promise<TelegramLinkToken> {
    return this.tokenModel.create(data);
  }

  /** Finds a token record by its SHA-256 hash, or null. */
  async findByHash(token_hash: string): Promise<TelegramLinkToken | null> {
    return this.tokenModel.findOne({ where: { token_hash } });
  }

  /**
   * Atomically marks a token as used, only if it is still unused and unexpired.
   * @returns true if THIS call consumed the token, false otherwise (race-safe).
   */
  async markUsed(id: number): Promise<boolean> {
    const [affected] = await this.tokenModel.update(
      { used_at: new Date() },
      { where: { id, used_at: null, expires_at: { [Op.gt]: new Date() } } },
    );
    return affected === 1;
  }

  /** Deletes every token (used or not) that belongs to a user. */
  async deleteByUserId(user_id: number): Promise<void> {
    await this.tokenModel.destroy({ where: { user_id } });
  }
}