import { Transform, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { trim, trimToNull } from '../../../../common/index.js';

/** A client-side party: exactly one of client_id / guest_client_name (checked in party-rules). */
export class CaseClientDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  client_id?: number | null;

  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(255)
  guest_client_name?: string | null;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  client_state: string;
}
