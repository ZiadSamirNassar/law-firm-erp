import { Module } from '@nestjs/common';
import { AttachmentsModule } from '../attachments/attachments.module.js';
import { PowerOfAttorneysModule } from '../power-of-attorneys/power-of-attorneys.module.js';
import { ClientsController } from './clients.controller.js';
import { ClientsService } from './clients.service.js';

/** Unified clients registry. Repositories come from the global DatabaseModule. */
@Module({
  imports: [AttachmentsModule, PowerOfAttorneysModule],
  controllers: [ClientsController],
  providers: [ClientsService],
  exports: [ClientsService],
})
export class ClientsModule {}