import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';

/** Verifies X-Telegram-Bot-Api-Secret-Token against TELEGRAM_WEBHOOK_SECRET (when configured). */
@Injectable()
export class TelegramWebhookGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  /**
   * Allows the request only if the secret header matches (constant-time compare).
   * If TELEGRAM_WEBHOOK_SECRET is not set, verification is skipped.
   * @throws ForbiddenException when the header is missing or wrong.
   */
  canActivate(context: ExecutionContext): boolean {
    const secret = this.config.get<string>('TELEGRAM_WEBHOOK_SECRET');
    if (!secret) return true;

    const req = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>();
    const provided = req.headers['x-telegram-bot-api-secret-token'] ?? '';

    const a = Buffer.from(provided);
    const b = Buffer.from(secret);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new ForbiddenException('Invalid webhook secret');
    }
    return true;
  }
}