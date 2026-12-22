import type { PaginationMeta } from './index'

export interface Paginated<T> {
  items: T[]
  pagination: PaginationMeta
}

/** Registered client (clients table). */
export interface Client {
  id: number
  client_name: string
  client_phone: string
  client_address: string | null
  national_id: string | null
  passport: string | null
  created_at: string
  updated_at: string
}

export interface CreateClientPayload {
  client_name: string
  client_phone: string
  client_address?: string
  national_id?: string
  passport?: string
}

/** PATCH /clients/:id — `null` clears an optional field. */
export interface UpdateClientPayload {
  client_name?: string
  client_phone?: string
  client_address?: string | null
  national_id?: string | null
  passport?: string | null
}

/** Response of POST /clients (201). */
export interface CreateClientResponse {
  message: string
  restored: boolean
  matched_by: 'national_id' | 'passport' | null
  restored_attachments: number
  client: Client
}

/** Response of GET /clients/:id. */
export interface ClientDetailResponse {
  client: Client
  attachments: Attachment[]
  poas: Poa[]
}

export interface PoaParty {
  id?: number
  client_id: number | null
  guest_client_name: string | null
  client?: { id: number; client_name: string } | null
}

export interface Poa {
  id: number
  power_number: string
  power_letter: string
  /** YYYY-MM-DD */
  power_date: string
  parties?: PoaParty[]
  created_at?: string
}

/** Strict XOR: exactly one of client_id / guest_client_name. */
export type PoaPartyPayload = { client_id: number } | { guest_client_name: string }

export interface CreatePoaPayload {
  power_number: string
  power_letter: string
  power_date: string
  parties: PoaPartyPayload[]
}

export type AttachableType = 'CLIENT' | 'POA'

export interface Attachment {
  id: number
  document_name: string
  attachable_type: AttachableType
  attachable_id: number
  created_at: string
  /** Only on GET /attachments/:id — temporary (10 min) signed URL. */
  url?: string
}

export interface AuditFields {
  created_by?: number | null
  updated_by?: number | null
  created_by_user?: { id: number; name: string } | null
  updated_by_user?: { id: number; name: string } | null
  updated_at?: string
}

export interface Poa extends AuditFields {
  id: number
  power_number: string
  power_letter: string
  /** YYYY-MM-DD */
  power_date: string
  parties?: PoaParty[]
  created_at?: string
}