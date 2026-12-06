import type { TelegramLinkTokenResponse, TelegramStatusResponse } from '../types'
import { api } from './axios'

export const telegramApi = {
  /** GET /telegram/status */
  async getStatus(): Promise<TelegramStatusResponse> {
    const { data } = await api.get<TelegramStatusResponse>('/telegram/status')
    return data
  },

  /** POST /telegram/link-token */
  async createLinkToken(): Promise<TelegramLinkTokenResponse> {
    const { data } = await api.post<TelegramLinkTokenResponse>('/telegram/link-token')
    return data
  },
}