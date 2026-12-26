import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '../../../common/index.js';
import { CasesRepository, ClientsRepository, type CurrentParties, type PartyChanges } from '../../../database/index.js';
import { CasesService } from '../core/cases.service.js';
import type { CaseRecord } from '../core/case.mapper.js';
import type { CaseClientDto, CaseOpponentDto, SyncPartiesDto } from './dto/index.js';
import { assertUniqueClients, toClientData, toOpponentData } from './party-rules.js';

type PartiesResult = Promise<{ message: string; case: CaseRecord }>;

@Injectable()
export class CasePartiesService {
  constructor(
    private readonly casesRepository: CasesRepository,
    private readonly clientsRepository: ClientsRepository,
    private readonly casesService: CasesService,
  ) {}

  /**
   * Makes the parties of a case match the sent lists.
   *
   * Process: rows with `id` are updated, rows without are created, existing rows not sent are archived.
   * An omitted list is untouched. An existing link to a now-archived client is kept as is.
   *
   * @param caseId - Case ID.
   * @param dto - `{ clients?, opponents? }`.
   * @param user - Authenticated user (audit columns).
   * @returns `{ message, case }`.
   * @throws BadRequestException - Party rules violated or a row id that is not in this case.
   * @throws NotFoundException - Case not found.
   */
  async sync(caseId: number, dto: SyncPartiesDto, user: AuthUser): PartiesResult {
    const active = await this.activeClientIds(dto.clients ?? []);

    return this.apply(caseId, user, (current) => {
      const changes: PartyChanges = {};
      if (dto.clients) {
        const byId = new Map(current.clients.map((c) => [c.id, c]));
        const next = dto.clients.map((c) => ({ id: c.id, data: toClientData(c) }));
        assertUniqueClients(next.map((n) => n.data.client_id));
        const sentIds = next.flatMap((n) => (n.id === undefined ? [] : [n.id]));
        if (new Set(sentIds).size !== sentIds.length) {
          throw new BadRequestException('The same client row id was sent twice');
        }
        for (const { id, data } of next) {
          if (id !== undefined && !byId.has(id)) throw new BadRequestException(`Client row #${id} is not in this case`);
          const unchanged = id !== undefined && byId.get(id)!.client_id === data.client_id;
          if (data.client_id !== null && !unchanged) this.assertActive(data.client_id, active);
        }
        const kept = new Set(sentIds);
        changes.addClients = next.filter((n) => n.id === undefined).map((n) => n.data);
        changes.updateClients = next.flatMap((n) => (n.id === undefined ? [] : [{ id: n.id, data: n.data }]));
        changes.removeClientIds = current.clients.filter((c) => !kept.has(c.id)).map((c) => c.id);
      }
      if (dto.opponents) {
        const ids = new Set(current.opponents.map((o) => o.id));
        const sent = dto.opponents.flatMap((o) => (o.id === undefined ? [] : [o.id]));
        if (new Set(sent).size !== sent.length || sent.some((id) => !ids.has(id))) {
          throw new BadRequestException('Opponent row ids must be unique and belong to this case');
        }
        changes.addOpponents = dto.opponents.filter((o) => o.id === undefined).map(toOpponentData);
        changes.updateOpponents = dto.opponents.flatMap((o) =>
          o.id === undefined ? [] : [{ id: o.id, data: toOpponentData(o) }],
        );
        changes.removeOpponentIds = [...ids].filter((id) => !sent.includes(id));
      }
      return changes;
    });
  }

  /**
   * Adds one client to a case.
   *
   * @param caseId - Case ID.
   * @param dto - `{ client_id | guest_client_name, client_state }`.
   * @param user - Authenticated user.
   * @returns `{ message, case }`.
   * @throws BadRequestException - XOR violated, duplicate, or unknown/archived client.
   * @throws NotFoundException - Case not found.
   */
  async addClient(caseId: number, dto: CaseClientDto, user: AuthUser): PartiesResult {
    const data = toClientData(dto);
    const active = await this.activeClientIds([dto]);
    return this.apply(caseId, user, (current) => {
      if (data.client_id !== null) this.assertActive(data.client_id, active);
      assertUniqueClients([...current.clients.map((c) => c.client_id), data.client_id]);
      return { addClients: [data] };
    });
  }

  /**
   * Archives one client row. A case must keep at least one client.
   *
   * @param caseId - Case ID.
   * @param partyId - case_clients row ID (not the client ID).
   * @param user - Authenticated user (deleted_by).
   * @returns `{ message, case }`.
   * @throws NotFoundException - Case or row not found.
   * @throws BadRequestException - It is the last client.
   */
  async removeClient(caseId: number, partyId: number, user: AuthUser): PartiesResult {
    return this.apply(caseId, user, (current) => {
      if (!current.clients.some((c) => c.id === partyId)) {
        throw new NotFoundException(`Client row #${partyId} not found in this case`);
      }
      if (current.clients.length === 1) throw new BadRequestException('A case must keep at least one client');
      return { removeClientIds: [partyId] };
    });
  }

  /**
   * Adds one opponent to a case.
   *
   * @param caseId - Case ID.
   * @param dto - `{ opponent_name, opponent_state? }`.
   * @param user - Authenticated user.
   * @returns `{ message, case }`.
   * @throws NotFoundException - Case not found.
   */
  async addOpponent(caseId: number, dto: CaseOpponentDto, user: AuthUser): PartiesResult {
    return this.apply(caseId, user, () => ({ addOpponents: [toOpponentData(dto)] }));
  }

  /**
   * Archives one opponent row.
   *
   * @param caseId - Case ID.
   * @param partyId - case_opponents row ID.
   * @param user - Authenticated user (deleted_by).
   * @returns `{ message, case }`.
   * @throws NotFoundException - Case or row not found.
   */
  async removeOpponent(caseId: number, partyId: number, user: AuthUser): PartiesResult {
    return this.apply(caseId, user, (current) => {
      if (!current.opponents.some((o) => o.id === partyId)) {
        throw new NotFoundException(`Opponent row #${partyId} not found in this case`);
      }
      return { removeOpponentIds: [partyId] };
    });
  }

  /**
   * Runs a party change under a lock on the case row, then returns the fresh case.
   *
   * @param caseId - Case ID.
   * @param user - Authenticated user.
   * @param plan - Pure function that checks the rules against current rows and returns the changes.
   * It must not query: the DB pool has one connection, held by the transaction.
   * @returns `{ message, case }`.
   * @throws NotFoundException - Case not found or archived.
   */
  private async apply(caseId: number, user: AuthUser, plan: (current: CurrentParties) => PartyChanges): PartiesResult {
    if (!(await this.casesRepository.changeParties(caseId, user.id, plan))) {
      throw new NotFoundException(`Case #${caseId} not found`);
    }
    return { message: 'Case parties updated successfully', case: await this.casesService.findOne(caseId) };
  }

  /**
   * Returns which of the sent client_id values belong to active clients.
   *
   * @param clients - Sent client parties.
   * @returns Set of active client IDs.
   * @throws Nothing.
   */
  private async activeClientIds(clients: CaseClientDto[]): Promise<Set<number>> {
    const ids = clients.flatMap((c) => (c.client_id ? [c.client_id] : []));
    if (ids.length === 0) return new Set();
    return new Set((await this.clientsRepository.findByIds(ids)).map((c) => c.id));
  }

  /**
   * Rejects a newly linked client that is unknown or archived.
   *
   * @param clientId - Client ID.
   * @param active - Active client IDs.
   * @returns Nothing.
   * @throws BadRequestException - Not an active client.
   */
  private assertActive(clientId: number, active: Set<number>): void {
    if (!active.has(clientId)) throw new BadRequestException(`Unknown or archived client id: ${clientId}`);
  }
}
