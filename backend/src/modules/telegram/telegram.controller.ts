import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { AuthUser, CurrentUser, JwtAuthGuard, Roles, RolesGuard, TelegramUpdate, TelegramWebhookGuard } from '../../common/index.js';
import { UserRole } from '../../utils/index.js';
import { SetupWebhookDto } from './dto/setup-webhook.dto.js';
import { TelegramService } from './telegram.service.js';

@Controller('telegram')
export class TelegramController {
  constructor(private readonly telegramService: TelegramService) {}

  /**
   * POST /telegram/link-token — any logged-in role.
   *
   * Process: generates a single-use link token bound to the current user and returns the t.me deep link.
   *
   * @param user - Authenticated user from the JWT (`id` is used).
   * @returns `{ link_url: string; expires_at: Date }`.
   * @throws UnauthorizedException (guard) if the token is missing/invalid.
   * @throws ServiceUnavailableException if the bot username is not configured.
   */
  @Post('link-token')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  createLinkToken(@CurrentUser() user: AuthUser ) {
    return this.telegramService.generateLinkToken(user.id);
  }

  /**
   * GET /telegram/status — any logged-in role.
   *
   * Process: checks whether the current user has a linked Telegram chat.
   *
   * @param user - Authenticated user from the JWT.
   * @returns `{ telegram_linked: boolean }` (the chat ID is never exposed).
   * @throws UnauthorizedException (guard) if the token is missing/invalid.
   */
  @Get('status')
  @UseGuards(JwtAuthGuard)
  getStatus(@CurrentUser() user: AuthUser) {
    return this.telegramService.getStatus(user.id);
  }

  /**
   * POST /telegram/webhook — public, called by Telegram only.
   *
   * Process: verifies the secret header (guard), processes the update, and ALWAYS answers 200 so Telegram does not retry non-fatal errors. Processing is awaited because serverless platforms may freeze the function after the response.
   *
   * @param update - Raw Telegram update body.
   * @returns `{ ok: true }`.
   * @throws ForbiddenException (guard) when TELEGRAM_WEBHOOK_SECRET is set and the header is missing/wrong.
   */
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @UseGuards(TelegramWebhookGuard)
  async receiveWebhook(@Body() update: TelegramUpdate) {
    await this.telegramService.handleUpdate(update);
    return { ok: true };
  }

  /**
   * POST /telegram/webhook/setup — ADMIN only.
   *
   * Process: registers `<base_url>/telegram/webhook` with Telegram (including the secret token if configured).
   *
   * @param dto - `{ base_url }` public HTTPS base URL of this backend.
   * @returns `{ message, webhook_url, secret_token_enabled }`.
   * @throws BadRequestException on validation failure; ForbiddenException if not ADMIN; ServiceUnavailableException if the bot token is missing; BadGatewayException if Telegram rejects the request.
   */
  @Post('webhook/setup')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  setupWebhook(@Body() dto: SetupWebhookDto) {
    return this.telegramService.setupWebhook(dto.base_url);
  }
}