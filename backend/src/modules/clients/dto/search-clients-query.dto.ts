import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto, trim } from '../../../common/index.js';

export class SearchClientsQueryDto extends PaginationQueryDto {
  /** Matches client_name, national_id or passport. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  q?: string;
}