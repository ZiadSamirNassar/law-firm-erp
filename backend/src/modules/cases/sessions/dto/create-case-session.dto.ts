import { Transform } from 'class-transformer';
import { IsDateString, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { trimToNull } from '../../../../common/index.js';

export class CreateCaseSessionDto {
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'session_date must be YYYY-MM-DD' })
  session_date: string;

  @IsNotEmpty()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, { message: 'session_time must be HH:mm or HH:mm:ss' })
  session_time: string;

  @IsOptional() @Transform(trimToNull) @IsString() @MaxLength(255)
  session_status?: string | null;

  @IsOptional() @Transform(trimToNull) @IsString() @MaxLength(10000)
  session_requirements?: string | null;

  @IsOptional() @Transform(trimToNull) @IsString() @MaxLength(10000)
  session_decision?: string | null;

  @IsOptional() @Transform(trimToNull) @IsString() @MaxLength(10000)
  session_notes?: string | null;
}
