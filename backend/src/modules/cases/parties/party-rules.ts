import { BadRequestException } from '@nestjs/common';
import type { CaseClientDto, CaseOpponentDto } from './dto/index.js';

/** Applies the XOR rule and returns the exact columns of a client party. */
export function toClientData(dto: CaseClientDto) {
  const client_id = dto.client_id ?? null;
  const guest_client_name = dto.guest_client_name || null;
  if ((client_id === null) === (guest_client_name === null)) {
    throw new BadRequestException('Each client must have exactly one of client_id or guest_client_name');
  }
  return { client_id, guest_client_name, client_state: dto.client_state };
}

/** Returns the exact columns of an opponent. */
export function toOpponentData(dto: CaseOpponentDto) {
  return { opponent_name: dto.opponent_name, opponent_state: dto.opponent_state || null };
}

/** A registered client can appear only once in a case. */
export function assertUniqueClients(clientIds: (number | null)[]): void {
  const ids = clientIds.filter((id) => id !== null);
  if (new Set(ids).size !== ids.length) {
    throw new BadRequestException('The same client cannot appear twice in one case');
  }
}
