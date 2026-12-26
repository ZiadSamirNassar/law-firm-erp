import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { trim, trimToNull } from '../../../../common/index.js';

export class CaseOpponentDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  opponent_name: string;

  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(255)
  opponent_state?: string | null;
}
