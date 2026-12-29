import { Transform, Type } from 'class-transformer';
import { IsDateString, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { trimToNull } from '../../../common/index.js';

/** The parent (entity_type / entity_id) comes from the route, never from the body. */
export class CreateExpenseDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false })
  @Min(0.01)
  @Max(9999999999.99)
  amount: number;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'expense_date must be YYYY-MM-DD' })
  expense_date: string;

  @IsOptional() @Transform(trimToNull) @IsString() @MaxLength(255)
  category?: string | null;

  @IsOptional() @Transform(trimToNull) @IsString() @MaxLength(10000)
  description?: string | null;
}
