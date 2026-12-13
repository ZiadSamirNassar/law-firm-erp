import type {
  AttendanceActionResponse,
  CheckInPayload,
  DailyAttendanceResponse,
  MyAttendanceResponse,
  PaginationParams,
  UserAttendanceResponse,
} from '../types'
import { api } from './axios'

export const attendanceApi = {
  /** POST /attendance/check-in (LAWYER, SECRETARY) */
  async checkIn(payload: CheckInPayload): Promise<AttendanceActionResponse> {
    const { data } = await api.post<AttendanceActionResponse>('/attendance/check-in', payload)
    return data
  },

  /** POST /attendance/check-out (LAWYER, SECRETARY) — no body, server time. */
  async checkOut(): Promise<AttendanceActionResponse> {
    const { data } = await api.post<AttendanceActionResponse>('/attendance/check-out')
    return data
  },

  /** POST /attendance/absent (LAWYER, SECRETARY) — no body, marks today as ABSENT. */
  async markAbsent(): Promise<AttendanceActionResponse> {
    const { data } = await api.post<AttendanceActionResponse>('/attendance/absent')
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