import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { trim } from '../../../common/index.js';
import { AttachableType } from '../../../utils/index.js';

/** Parent types that can receive attachments today (CASE / FEE are not built yet). */
export const SUPPORTED_ATTACHABLE_TYPES = [AttachableType.CLIENT, AttachableType.POA];

export class CreateAttachmentDto {
  @IsIn(SUPPORTED_ATTACHABLE_TYPES)
  attachable_type: AttachableType;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  attachable_id: number;

  /** Optional: defaults to the original file name. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  document_name?: string;
}

/** Query of GET /attachments. */
export class ListAttachmentsQueryDto {
  @IsIn(SUPPORTED_ATTACHABLE_TYPES)
  attachable_type: AttachableType;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  attachable_id: number;
}