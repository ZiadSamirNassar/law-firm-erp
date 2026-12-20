import type { CreatePoaPayload, Paginated, Poa } from '../types'
import { api } from './axios'
import { toPage } from './paged'

/** Accepts either the POA itself or a `{ poa }` wrapper. */
function unwrap(data: Poa | { poa: Poa }): Poa {
  return 'poa' in data ? data.poa : data
}

export const poasApi = {
  /** GET /poas?q&page&limit (q matches number/letter) */
  async list(params: { q?: string; page?: number; limit?: number } = {}): Promise<Paginated<Poa>> {
    const { data } = await api.get<Paginated<Poa> | Poa[]>('/poas', { params })
    return toPage(data)
  },

  /** GET /poas/:id */
  async get(id: number): Promise<Poa> {
    const { data } = await api.get<Poa | { poa: Poa }>(`/poas/${id}`)
    return unwrap(data)
  },

  /** POST /poas */
  async create(payload: CreatePoaPayload): Promise<Poa> {
    const { data } = await api.post<Poa | { poa: Poa }>('/poas', payload)
    return unwrap(data)
  },

  /** DELETE /poas/:id (ADMIN) — archive. */
  async archive(id: number): Promise<void> {
    await api.delete(`/poas/${id}`)
  },
}