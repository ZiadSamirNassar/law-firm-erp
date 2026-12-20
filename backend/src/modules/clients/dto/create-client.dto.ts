import { Transform } from 'class-transformer';
import { IsArray, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { trim, trimToNull } from '../../../common/index.js';

/** Body of POST /clients (JSON or multipart/form-data with `files`). */
export class CreateClientDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  client_name: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  client_phone: string;

  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  client_address?: string | null;

  /** national_id OR passport is required (checked in the service). */
  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(50)
  national_id?: string | null;

  @IsOptional()
  @Transform(trimToNull)
  @IsString()
  @MaxLength(50)
  passport?: string | null;

  /** Names of the uploaded `files`, matched by index (a single value is wrapped into an array). */
  @IsOptional()
  @Transform(({ value }) => (value === undefined || Array.isArray(value) ? value : [value]))
  @IsArray()
  @IsString({ each: true })
  @MaxLength(255, { each: true })
  document_names?: string[];
}