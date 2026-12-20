import { Module } from '@nestjs/common';
import { StorageModule } from '../../common/storage/storage.module.js';
import { AttachmentsController } from './attachments.controller.js';
import { AttachmentsService } from './attachments.service.js';

/** Polymorphic attachments + storage. Repositories come from the global DatabaseModule. */
@Module({
  imports: [StorageModule],
  controllers: [AttachmentsController],
  providers: [AttachmentsService],
  exports: [AttachmentsService],
})
export class AttachmentsModule {}