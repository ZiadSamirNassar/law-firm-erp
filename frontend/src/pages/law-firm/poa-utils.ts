import type { PoaParty } from '../../types'

/** Display name of a POA party (registered client name or guest text). */
export function partyName(p: PoaParty): string {
  return p.client?.client_name ?? p.guest_client_name ?? (p.client_id ? `عميل #${p.client_id}` : '—')
}