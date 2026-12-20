import type {
  Client,
  ClientDetailResponse,
  CreateClientPayload,
  CreateClientResponse,
  Paginated,
  UpdateClientPayload,
} from '../types'
import { api } from './axios'
import { toPage } from './paged'

export const clientsApi = {
  /** GET /clients?q&page&limit (active clients only) */
  async list(params: { q?: string; page?: number; limit?: number } = {}): Promise<Paginated<Client>> {
    const { data } = await api.get<Paginated<Client> | Client[]>('/clients', { params })
    return toPage(data)
  },

  /** GET /clients/:id → { client, attachments, poas } */
  async get(id: number): Promise<ClientDetailResponse> {
    const { data } = await api.get<ClientDetailResponse>(`/clients/${id}`)
    return data
  },

  /** POST /clients (JSON; files are uploaded separately via /attachments) */
  async create(payload: CreateClientPayload): Promise<CreateClientResponse> {
    const { data } = await api.post<CreateClientResponse>('/clients', payload)
    return data
  },

  /** PATCH /clients/:id */
  async update(id: number, payload: UpdateClientPayload): Promise<Client> {
    const { data } = await api.patch<Client>(`/clients/${id}`, payload)
    return data
  },

  /** DELETE /clients/:id (ADMIN) — archives the client and its attachments. */
  async archive(id: number): Promise<void> {
    await api.delete(`/clients/${id}`)
  },
}