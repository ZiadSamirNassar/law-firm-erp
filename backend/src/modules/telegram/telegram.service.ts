import {
    BadGatewayException,
    Injectable,
    Logger,
    ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import { UniqueConstraintError } from 'sequelize';
import { TelegramUpdate } from '../../common/index.js';
import { TelegramLinkTokensRepository, UsersRepository } from '../../database/index.js';
import { TelegramApiClient, TelegramApiError } from './telegram-api.client.js';
import { TelegramNotificationService } from './telegram-notification.service.js';

const DEFAULT_TTL_MINUTES = 10;
const START_COMMAND = /^\/start(?:@\w+)?(?:\s+(\S+))?\s*$/;

/** Account-linking flow and webhook update handling. */
@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly api: TelegramApiClient,
    private readonly notifier: TelegramNotificationService,
    private readonly usersRepository: UsersRepository,
    private readonly tokensRepository: TelegramLinkTokensRepository,
  ) {}

  /**
   * Generates a short-lived, single-use link token for the current user.
   *
   * Process:
   * 1. Verifies TELEGRAM_BOT_USERNAME is configured.
   * 2. Deletes the user's previous tokens (only one valid link at a time).
   * 3. Creates a cryptographically random token (32 bytes, base64url) and stores ONLY its SHA-256 hash with an expiry (TELEGRAM_LINK_TOKEN_TTL_MINUTES, default 10).
   * 4. Builds https://t.me/<bot>?start=<token>.
   *
   * @param userId - ID of the logged-in user (Users.id).
   * @returns `{ link_url: string; expires_at: Date }`.
   * @throws ServiceUnavailableException if TELEGRAM_BOT_USERNAME is not configured.
   */
  async generateLinkToken(userId: number): Promise<{ link_url: string; expires_at: Date }> {
    const username = this.config.get<string>('TELEGRAM_BOT_USERNAME')?.replace(/^@/, '');
    if (!username) {
      throw new ServiceUnavailableException('Telegram bot is not configured');
    }

    const token = randomBytes(32).toString('base64url');
    const expires_at = new Date(Date.now() + this.getTtlMinutes() * 60_000);

    await this.tokensRepository.deleteByUserId(userId);
    await this.tokensRepository.create({
      user_id: userId,
      token_hash: this.hash(token),
      expires_at,
    });

    return { link_url: `https://t.me/${username}?start=${token}`, expires_at };
  }

  /**
   * Returns whether the user's Telegram is linked, without exposing the chat ID.
   *
   * @param userId - ID of the logged-in user.
   * @returns `{ telegram_linked: boolean }`.
   * @throws Nothing (an unknown user simply yields false).
   */
  async getStatus(userId: number): Promise<{ telegram_linked: boolean }> {
    const user = await this.usersRepository.findById(userId);
    return { telegram_linked: !!user?.telegram_chat_id };
  }

  /**
   * Processes one Telegram update. Never throws, so the webhook always answers 200.
   *
   * Process: ignores anything that is not a text message in a private chat; routes `/start [token]` to handleStart; ignores other commands.
   *
   * @param update - Raw Telegram update body.
   * @returns Resolves when processing finished (errors are logged, not thrown).
   * @throws Nothing: all errors are caught and logged.
   */
  async handleUpdate(update: TelegramUpdate): Promise<void> {
    try {
      const message = update?.message;
      if (!message?.text || message.chat?.type !== 'private') return;

      const match = START_COMMAND.exec(message.text.trim());
      if (!match) return;

      await this.handleStart(String(message.chat.id), match[1]);
    } catch (error) {
      this.logger.error(`Failed to handle Telegram update: ${(error as Error).message}`);
    }
  }

  /**
   * Registers the webhook URL with Telegram (ADMIN helper).
   *
   * Process: normalizes the base URL, appends /telegram/webhook, calls setWebhook with the secret token when TELEGRAM_WEBHOOK_SECRET is set.
   *
   * @param baseUrl - Public HTTPS base URL of this backend.
   * @returns `{ message, webhook_url, secret_token_enabled }`.
   * @throws ServiceUnavailableException if TELEGRAM_BOT_TOKEN is missing.
   * @throws BadGatewayException if Telegram rejects or fails the setWebhook call.
   */
  async setupWebhook(baseUrl: string): Promise<{
    message: string;
    webhook_url: string;
    secret_token_enabled: boolean;
  }> {
    if (!this.api.isConfigured()) {
      throw new ServiceUnavailableException('Telegram bot is not configured');
    }
    const webhook_url = `${baseUrl.replace(/\/+$/, '')}/telegram/webhook`;
    const secret = this.config.get<string>('TELEGRAM_WEBHOOK_SECRET');

    try {
      await this.api.setWebhook(webhook_url, secret || undefined);
    } catch (error) {
      throw new BadGatewayException((error as TelegramApiError).message);
    }
    return { message: 'Webhook registered successfully', webhook_url, secret_token_enabled: !!secret };
  }

  /**
   * Handles `/start [token]`.
   *
   * Process:
   * 1. No token / unknown / expired / used token → asks the user to generate a fresh link from their profile.
   * 2. chat_id already linked to ANOTHER user → replies that it is already linked.
   * 3. Target user missing or inactive → invalid-link reply.
   * 4. Atomically consumes the token (race-safe), saves telegram_chat_id, replies with success.
   *
   * @param chatId - String form of message.chat.id.
   * @param token - Raw token from the deep link, if any.
   * @returns Resolves after the reply was sent.
   * @throws Nothing relevant: Telegram send failures are swallowed by the notifier; DB errors bubble to handleUpdate, which logs them.
   */
  private async handleStart(chatId: string, token?: string): Promise<void> {
    if (!token) {
      await this.notifier.sendToChatId(chatId, MESSAGES.invalid);
      return;
    }

    const record = await this.tokensRepository.findByHash(this.hash(token));
    if (!record || record.used_at || record.expires_at.getTime() <= Date.now()) {
      await this.notifier.sendToChatId(chatId, MESSAGES.invalid);
      return;
    }

    const owner = await this.usersRepository.findByTelegramChatId(chatId);
    if (owner && owner.id !== record.user_id) {
      await this.notifier.sendToChatId(chatId, MESSAGES.linkedToAnother);
      return;
    }

    const user = await this.usersRepository.findById(record.user_id);
    if (!user || !user.is_active) {
      await this.notifier.sendToChatId(chatId, MESSAGES.invalid);
      return;
    }

    if (!(await this.tokensRepository.markUsed(record.id))) {
      await this.notifier.sendToChatId(chatId, MESSAGES.invalid);
      return;
    }

    try {
      await this.usersRepository.updateById(user.id, { telegram_chat_id: chatId });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        await this.notifier.sendToChatId(chatId, MESSAGES.linkedToAnother);
        return;
      }
      throw error;
    }

    await this.notifier.sendToChatId(chatId, MESSAGES.success(user.name));
  }

  /**
   * Reads the token TTL from env.
   * @returns TTL in minutes (default 10 if unset or invalid).
   * @throws Nothing.
   */
  private getTtlMinutes(): number {
    const value = Number(this.config.get<string>('TELEGRAM_LINK_TOKEN_TTL_MINUTES'));
    return Number.isFinite(value) && value > 0 ? value : DEFAULT_TTL_MINUTES;
  }

  /**
   * Hashes a raw token with SHA-256 (hex).
   * @param token - Raw token string.
   * @returns 64-char hex digest.
   * @throws Nothing.
   */
  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}

const MESSAGES = {
  invalid:
    'رابط الربط غير صالح أو منتهي. من فضلك ادخل على صفحة الملف الشخصي في النظام واضغط "ربط حساب تيليجرام" لإنشاء رابط جديد.',
  linkedToAnother: 'حساب تيليجرام هذا مرتبط بالفعل بمستخدم آخر في النظام.',
  success: (name: string) =>
    `✅ تم ربط حساب تيليجرام بنجاح يا ${name}. ستصلك الإشعارات هنا.`,
};