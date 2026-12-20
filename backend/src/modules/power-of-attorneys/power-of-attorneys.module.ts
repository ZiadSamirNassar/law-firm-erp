import { Module } from '@nestjs/common';
import { PowerOfAttorneysController } from './power-of-attorneys.controller.js';
import { PowerOfAttorneysService } from './power-of-attorneys.service.js';

/** Powers of attorney. Repositories come from the global DatabaseModule. */
@Module({
  controllers: [PowerOfAttorneysController],
  providers: [PowerOfAttorneysService],
  exports: [PowerOfAttorneysService],
})
export class PowerOfAttorneysModule {}