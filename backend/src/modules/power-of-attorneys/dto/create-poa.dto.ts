import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize, IsArray, IsInt, IsISO8601, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, Min,
  ValidateNested,
} from 'class-validator';
import { trim } from '../../../common/index.js';

/** One party: exactly one of `client_id` / `guest_client_name` (XOR enforced in the service). */
export class PoaPartyDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  client_id?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  guest_client_name?: string;
}

export class CreatePoaDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  power_number: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  power_letter: string;

  /** `YYYY-MM-DD`. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'power_date must be in YYYY-MM-DD format' })
  @IsISO8601({ strict: true })
  power_date: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PoaPartyDto)
  parties: PoaPartyDto[];
}