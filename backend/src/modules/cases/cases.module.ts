import { Module } from '@nestjs/common';
import { ExpensesModule } from '../expenses/expenses.module.js';
import { CasesService } from './core/cases.service.js';
import { CasesController } from './core/cases.controller.js';
import { CaseExpensesController } from './fees/case-expenses.controller.js';
import { CaseSessionsController } from './sessions/case-sessions.controller.js';
import { CaseSessionsService } from './sessions/case-sessions.service.js';

@Module({
  imports: [ExpensesModule],
  controllers: [CasesController, CaseSessionsController, CaseExpensesController],
  providers: [CasesService, CaseSessionsService],
  exports: [CasesService, CaseSessionsService, ExpensesModule],
})
export class CasesModule {}
