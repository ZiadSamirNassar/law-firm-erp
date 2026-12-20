import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateClientDto } from './create-client.dto.js';

/** Any subset of the client fields (attachments are managed through /attachments). */
export class UpdateClientDto extends PartialType(OmitType(CreateClientDto, ['document_names'] as const)) {}