import { Injectable, Logger } from '@nestjs/common';
import { UsersRepository } from '../../database/repositories/users.repository.js';
import { TelegramApiClient } from './telegram-api.client.js';
import { TelegramSendOptions } from '../../common/index.js';

/**
 * Injectable service other modules (Attendance, Cases, Sessions...) use to send Telegram messages.
 * Every method is fail-safe: it never throws, so it can never break the main business operation.
 */
@Injectable()
export class TelegramNotificationService {
  private readonly logger = new Logger(TelegramNotificationService.name);

  constructor(
    private readonly api: TelegramApiClient,
    private readonly usersRepository: UsersRepository,
  ) {}

  /**
   * Sends a message to a raw Telegram chat ID.
   *
   * Process: skips if the bot is not configured, otherwise calls Telegram and logs failures.
   *
   * @param chatId - Telegram chat ID as string.
   * @param text - Message text.
   * @param options - Optional parse_mode / disable_notification.
   * @returns true if Telegram accepted the message, false otherwise (never rejects).
   * @throws Nothing: all errors are caught and logged as warnings.
   */
  async sendToChatId(
    chatId: string,
    text: string,
    options?: TelegramSendOptions,
  ): Promise<boolean> {
    if (!this.api.isConfigured()) {
      this.logger.warn('Telegram bot is not configured; message skipped');
      return false;
    }
    try {
      await this.api.sendMessage(chatId, text, options);
      return true;
    } catch (error) {
      this.logger.warn(`Failed to send Telegram message: ${(error as Error).message}`);
      return false;
    }
  }

  /**
   * Sends a message to a system user via their linked Telegram chat.
   *
   * Process: loads the user, requires is_active and a non-null telegram_chat_id, then delegates to sendToChatId.
   *
   * @param userId - ID of the target user (Users.id).
   * @param text - Message text.
   * @param options - Optional parse_mode / disable_notification.
   * @returns true if delivered; false if the user is missing/inactive/not linked or sending failed.
   * @throws Nothing: all errors are caught and logged.
   */
  async sendToUser(
    userId: number,
    text: string,
    options?: TelegramSendOptions,
  ): Promise<boolean> {
    try {
      const user = await this.usersRepository.findById(userId);
      if (!user || !user.is_active || !user.telegram_chat_id) {
        this.logger.warn(`User ${userId} has no active linked Telegram; message skipped`);
        return false;
      }
      return await this.sendToChatId(user.telegram_chat_id, text, options);
    } catch (error) {
      this.logger.warn(`sendToUser(${userId}) failed: ${(error as Error).message}`);
      return false;
    }
  }

  /**
   * Sends a message to every active ADMIN that has a linked Telegram chat.
   *
   * Process: loads eligible admins, sends in parallel, counts successes.
   *
   * @param text - Message text.
   * @param options - Optional parse_mode / disable_notification.
   * @returns Number of admins the message was delivered to (0 if none).
   * @throws Nothing: all errors are caught and logged.
   */
  async sendToAdmins(text: string, options?: TelegramSendOptions): Promise<number> {
    try {
      const admins = await this.usersRepository.findActiveAdminsWithTelegram();
      if (admins.length === 0) {
        this.logger.warn('No active admin with linked Telegram; admin alert skipped');
        return 0;
      }
      const results = await Promise.all(
        admins.map((admin) => this.sendToChatId(admin.telegram_chat_id as string, text, options)),
      );
      return results.filter(Boolean).length;
    } catch (error) {
      this.logger.warn(`sendToAdmins failed: ${(error as Error).message}`);
      return 0;
    }
  }
}