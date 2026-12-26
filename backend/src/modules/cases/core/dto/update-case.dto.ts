import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateCaseDto } from './create-case.dto.js';

/** Case fields only; parties are changed through the parties endpoints. `null` is rejected for required fields. */
export class UpdateCaseDto extends PartialType(OmitType(CreateCaseDto, ['clients', 'opponents'] as const), {
  skipNullProperties: false,
}) {}
