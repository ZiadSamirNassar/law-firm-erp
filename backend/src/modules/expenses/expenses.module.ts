import { Module } from '@nestjs/common';
import { ExpensesService } from './expenses.service.js';

/** Shared expenses logic. Repositories come from the global DatabaseModule. */
@Module({
  providers: [ExpensesService],
  exports: [ExpensesService],
})
export class ExpensesModule {}
