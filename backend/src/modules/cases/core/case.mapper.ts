import type { Case } from '../../../database/index.js';

/** API shape of a case with its parties. */
export function toCaseRecord(found: Case) {
  // For an archived case, show only the parties archived together with it.
  const visible = (p: { deleted_at: Date | null }) =>
    !p.deleted_at || p.deleted_at.getTime() === found.deleted_at?.getTime();
  const byId = (a: { id: number }, b: { id: number }) => a.id - b.id;

  return {
    id: found.id,
    case_number: found.case_number,
    case_date: found.case_date,
    case_type: found.case_type,
    court: found.court,
    case_subject: found.case_subject ?? null,
    created_by: found.created_by ?? null,
    updated_by: found.updated_by ?? null,
    deleted_by: found.deleted_by ?? null,
    created_at: found.created_at,
    updated_at: found.updated_at,
    deleted_at: found.deleted_at ?? null,
    clients: [...(found.clients ?? [])].filter(visible).sort(byId).map((p) => ({
      id: p.id,
      client_id: p.client_id,
      guest_client_name: p.guest_client_name,
      client_state: p.client_state,
      display_name: p.client?.client_name ?? p.guest_client_name ?? '',
      client: p.client
        ? { id: p.client.id, client_name: p.client.client_name, client_phone: p.client.client_phone }
        : null,
    })),
    opponents: [...(found.opponents ?? [])].filter(visible).sort(byId).map((o) => ({
      id: o.id,
      opponent_name: o.opponent_name,
      opponent_state: o.opponent_state,
    })),
  };
}

export type CaseRecord = ReturnType<typeof toCaseRecord>;
