import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsOptional, Min, ValidateIf, ValidateNested } from 'class-validator';
import { CaseClientDto } from './case-client.dto.js';
import { CaseOpponentDto } from './case-opponent.dto.js';

/** `id` present = update that row; absent = create a new one. */
export class SyncCaseClientDto extends CaseClientDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  id?: number;
}

export class SyncCaseOpponentDto extends CaseOpponentDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  id?: number;
}

/** Each list that is sent is the FINAL state of that side; an omitted list is left untouched. */
export class SyncPartiesDto {
  @ValidateIf((_, v) => v !== undefined)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => SyncCaseClientDto)
  clients?: SyncCaseClientDto[];

  @ValidateIf((_, v) => v !== undefined)
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => SyncCaseOpponentDto)
  opponents?: SyncCaseOpponentDto[];
}
