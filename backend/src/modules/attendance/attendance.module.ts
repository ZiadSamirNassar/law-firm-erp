import { Module } from '@nestjs/common';
import { TelegramModule } from '../telegram/telegram.module.js';
import { AttendanceController } from './attendance.controller.js';
import { AttendanceService } from './attendance.service.js';

/** Attendance check-in. Repositories come from the global DatabaseModule. */
@Module({
  imports: [TelegramModule],
  controllers: [AttendanceController],
  providers: [AttendanceService],
})
export class AttendanceModule {}