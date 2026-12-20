import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto, trim } from '../../../common/index.js';

export class SearchPoasQueryDto extends PaginationQueryDto {
  /** Matches power_number or power_letter. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  q?: string;
}