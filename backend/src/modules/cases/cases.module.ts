import { Module } from '@nestjs/common';
import { CasesController } from './core/cases.controller.js';
import { CasesService } from './core/cases.service.js';
import { CasePartiesController } from './parties/case-parties.controller.js';
import { CasePartiesService } from './parties/case-parties.service.js';

/** Litigation cases. Repositories come from the global DatabaseModule. */
@Module({
  controllers: [CasesController, CasePartiesController],
  providers: [CasesService, CasePartiesService],
  exports: [CasesService],
})
export class CasesModule {}
