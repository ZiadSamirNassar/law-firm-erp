import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { PaginationQueryDto, trim } from '../../../../common/index.js';

export class SearchCasesQueryDto extends PaginationQueryDto {
  /** Matches case number, subject, court, client name or opponent name. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(255)
  q?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  court?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  case_type?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  case_date?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  client_id?: number;

  /** ADMIN only: list archived cases instead of active ones. */
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  archived?: boolean;
}
