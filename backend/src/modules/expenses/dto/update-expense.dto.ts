import { PartialType } from '@nestjs/mapped-types';
import { CreateExpenseDto } from './create-expense.dto.js';

/** All fields optional. `null` is still validated, so amount and date cannot be cleared. */
export class UpdateExpenseDto extends PartialType(CreateExpenseDto, { skipNullProperties: false }) {}
