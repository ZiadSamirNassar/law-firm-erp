import { Module } from '@nestjs/common';
import { TelegramApiClient } from './telegram-api.client.js';
import { TelegramNotificationService } from './telegram-notification.service.js';
import { TelegramController } from './telegram.controller.js';
import { TelegramService } from './telegram.service.js';

/** Telegram integration. Repositories come from the global DatabaseModule. */
@Module({
  controllers: [TelegramController],
  providers: [TelegramApiClient, TelegramService, TelegramNotificationService],
  exports: [TelegramNotificationService],
})
export class TelegramModule {}