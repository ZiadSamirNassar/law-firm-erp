import type {
  CreateUserPayload,
  MessageResponse,
  ResetPasswordPayload,
  UpdateUserPayload,
  User,
} from '../types'
import { api } from './axios'

export const usersApi = {
  /** GET /users */
  async list(): Promise<User[]> {
    const { data } = await api.get<User[]>('/users')
    return data
  },

  /** POST /users */
  async create(payload: CreateUserPayload): Promise<User> {
    const { data } = await api.post<User>('/users', payload)
    return data
  },

  /** PATCH /users/:id */
  async update(id: number, payload: UpdateUserPayload): Promise<User> {
    const { data } = await api.patch<User>(`/users/${id}`, payload)
    return data
  },

  /** PATCH /users/:id/reset-password */
  async resetPassword(id: number, payload: ResetPasswordPayload): Promise<MessageResponse> {
    const { data } = await api.patch<MessageResponse>(`/users/${id}/reset-password`, payload)
    return data
  },
}