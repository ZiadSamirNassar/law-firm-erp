import type {
  CheckInPayload,
  CheckInResponse,
  DailyAttendanceResponse,
  MyAttendanceResponse,
  PaginationParams,
  UserAttendanceResponse,
} from '../types'
import { api } from './axios'

export const attendanceApi = {
  /** POST /attendance/check-in (LAWYER, SECRETARY) */
  async checkIn(payload: CheckInPayload): Promise<CheckInResponse> {
    const { data } = await api.post<CheckInResponse>('/attendance/check-in', payload)
    return data
  },

  /** GET /attendance/me?page&limit (LAWYER, SECRETARY) */
  async getMine(params: PaginationParams = {}): Promise<MyAttendanceResponse> {
    const { data } = await api.get<MyAttendanceResponse>('/attendance/me', { params })
    return data
  },

  /** GET /attendance/daily?date=YYYY-MM-DD (ADMIN). Omit `date` for today's server date. */
  async getDaily(date?: string): Promise<DailyAttendanceResponse> {
    const { data } = await api.get<DailyAttendanceResponse>('/attendance/daily', {
      params: date ? { date } : undefined,
    })
    return data
  },

  /** GET /attendance/users/:userId?page&limit (ADMIN) */
  async getUserHistory(userId: number, params: PaginationParams = {}): Promise<UserAttendanceResponse> {
    const { data } = await api.get<UserAttendanceResponse>(`/attendance/users/${userId}`, { params })
    return data
  },
}