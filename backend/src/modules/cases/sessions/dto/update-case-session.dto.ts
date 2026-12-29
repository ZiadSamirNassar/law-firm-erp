import { PartialType } from '@nestjs/mapped-types';
import { CreateCaseSessionDto } from './create-case-session.dto.js';

/** All fields optional. `null` is still validated, so date and time cannot be cleared. */
export class UpdateCaseSessionDto extends PartialType(CreateCaseSessionDto, { skipNullProperties: false }) {}
