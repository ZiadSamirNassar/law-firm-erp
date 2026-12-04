import type { ChangePasswordPayload, LoginPayload, LoginResponse, MessageResponse } from '../types'
import { api } from './axios'

export const authApi = {
  /** POST /auth/login */
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login', payload)
    return data
  },

  /** PATCH /auth/change-password */
  async changePassword(payload: ChangePasswordPayload): Promise<MessageResponse> {
    const { data } = await api.patch<MessageResponse>('/auth/change-password', payload)
    return data
  },
}