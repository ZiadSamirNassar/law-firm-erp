import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TelegramSendOptions } from '../../common/index.js';

/** Thrown when Telegram rejects a call or the bot is not configured. */
export class TelegramApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TelegramApiError';
  }
}

/** Thin wrapper over the Telegram Bot HTTP API using native fetch (no external libraries). */
@Injectable()
export class TelegramApiClient {
  private static readonly TIMEOUT_MS = 8000;

  constructor(private readonly config: ConfigService) {}

  /**
   * Checks whether the bot token is configured.
   *
   * Process: reads TELEGRAM_BOT_TOKEN from the environment.
   *
   * @returns true when a non-empty token exists.
   * @throws Nothing.
   */
  isConfigured(): boolean {
    return !!this.config.get<string>('TELEGRAM_BOT_TOKEN');
  }

  /**
   * Sends a text message to a Telegram chat.
   *
   * Process: calls the `sendMessage` method with chat_id, text and optional options.
   *
   * @param chatId - Telegram chat ID (stored as string in Users.telegram_chat_id).
   * @param text - Message text (max 4096 chars, enforced by Telegram).
   * @param options - Optional parse_mode / disable_notification.
   * @returns Resolves when Telegram accepted the message.
   * @throws TelegramApiError if the token is missing, the request fails/times out, or Telegram returns ok=false.
   */
  async sendMessage(
    chatId: string,
    text: string,
    options: TelegramSendOptions = {},
  ): Promise<void> {
    await this.call('sendMessage', { chat_id: chatId, text, ...options });
  }

  /**
   * Registers the webhook URL with Telegram.
   *
   * Process: calls `setWebhook` with the URL, the secret token (if provided) and allowed_updates=['message'].
   *
   * @param url - Public HTTPS URL Telegram will POST updates to.
   * @param secretToken - Optional secret echoed by Telegram in X-Telegram-Bot-Api-Secret-Token.
   * @returns Resolves when Telegram confirmed the webhook.
   * @throws TelegramApiError if the token is missing, the request fails, or Telegram rejects the URL.
   */
  async setWebhook(url: string, secretToken?: string): Promise<void> {
    await this.call('setWebhook', {
      url,
      allowed_updates: ['message'],
      ...(secretToken ? { secret_token: secretToken } : {}),
    });
  }

  /**
   * Performs a Bot API call.
   *
   * Process: builds the URL from the token, POSTs JSON with a timeout, validates the `ok` flag.
   * Error messages never include the URL, so the bot token cannot leak into logs.
   *
   * @param method - Bot API method name (e.g. 'sendMessage').
   * @param body - JSON payload.
   * @returns Resolves on success.
   * @throws TelegramApiError on missing token, network error/timeout, or ok=false.
   */
  private async call(method: string, body: Record<string, unknown>): Promise<void> {
    const token = this.config.get<string>('TELEGRAM_BOT_TOKEN');
    if (!token) {
      throw new TelegramApiError('TELEGRAM_BOT_TOKEN is not configured');
    }

    let data: { ok: boolean; description?: string };
    try {
      const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TelegramApiClient.TIMEOUT_MS),
      });
      data = (await response.json()) as { ok: boolean; description?: string };
    } catch (error) {
      const reason = error instanceof Error ? error.name : 'unknown error';
      throw new TelegramApiError(`Telegram ${method} request failed (${reason})`);
    }

    if (!data.ok) {
      throw new TelegramApiError(`Telegram ${method} rejected: ${data.description ?? 'unknown'}`);
    }
  }
}