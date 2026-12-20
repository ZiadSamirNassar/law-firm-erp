export const USER_ROLES = ['ADMIN', 'LAWYER', 'SECRETARY'] as const
export type UserRole = (typeof USER_ROLES)[number]

export * from './law-firm'

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'مدير النظام',
  LAWYER: 'محامي',
  SECRETARY: 'سكرتارية',
}

/** User object returned by POST /auth/login (stored in sessionStorage). */
export interface SessionUser {
  id: number
  name: string
  user_name: string
  role: UserRole
}

/** Full user object returned by the /users endpoints (never contains a password). */
export interface User extends SessionUser {
  is_active: boolean
  telegram_chat_id: string | null
  created_at: string
  updated_at: string
}

export interface LoginPayload {
  user_name: string
  password: string
}

export interface LoginResponse {
  access_token: string
  user: SessionUser
}

export interface ChangePasswordPayload {
  old_password: string
  new_password: string
  confirm_password: string
}

export interface CreateUserPayload {
  name: string
  user_name: string
  password: string
  role: UserRole
  is_active?: boolean
}

export interface UpdateUserPayload {
  name?: string
  role?: UserRole
  is_active?: boolean
}

export interface ResetPasswordPayload {
  new_password: string
}

export interface MessageResponse {
  message: string
}

/** Standard error body returned by the backend. */
export interface ServerErrorBody {
  statusCode: number
  message: string | string[]
  error: string
}

/** Response of GET /telegram/status. */
export interface TelegramStatusResponse {
  telegram_linked: boolean
}

/** Response of POST /telegram/link-token (expires_at is an ISO date string). */
export interface TelegramLinkTokenResponse {
  link_url: string
  expires_at: string
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT'

/** One day record as returned by the API. Times/coordinates/map_url are null when ABSENT (check_out_time is also null until check-out). */
export interface AttendanceRecord {
  id: number
  user_id: number
  /** YYYY-MM-DD in the server timezone. */
  date: string
  status: AttendanceStatus
  /** HH:mm:ss (24h); null when ABSENT. */
  check_in_time: string | null
  /** HH:mm:ss (24h); null until check-out, always null when ABSENT. */
  check_out_time: string | null
  latitude: number | null
  longitude: number | null
  /** Google Maps link; null when there are no coordinates. */
  map_url: string | null
  created_at: string
}

export interface TodayAttendance {
  date: string
  checked_in: boolean
  checked_out: boolean
  absent: boolean
  record: AttendanceRecord | null
}

/** Response of POST /attendance/check-in (201), /check-out (200) and /absent (201). */
export interface AttendanceActionResponse {
  message: string
  attendance: AttendanceRecord
}

/** Basic user info attached to attendance results (never includes a password). */
export interface AttendanceUserInfo {
  id: number
  name: string
  user_name: string
  role: UserRole
}

/** Check-in with its owner (GET /attendance/daily). */
export interface AdminAttendanceRecord extends AttendanceRecord {
  user: AttendanceUserInfo
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  total_pages: number
  has_more: boolean
}

export interface PaginationParams {
  page?: number
  limit?: number
}

export interface CheckInPayload {
  latitude: number
  longitude: number
}

/** @deprecated use AttendanceActionResponse */
export type CheckInResponse = AttendanceActionResponse

/** Response of GET /attendance/me. */
export interface MyAttendanceResponse {
  today: TodayAttendance
  items: AttendanceRecord[]
  pagination: PaginationMeta
}

/** Response of GET /attendance/daily. */
export interface DailyAttendanceResponse {
  date: string
  total: number
  items: AdminAttendanceRecord[]
}

/** Response of GET /attendance/users/:userId. */
export interface UserAttendanceResponse {
  user: AttendanceUserInfo
  items: AttendanceRecord[]
  pagination: PaginationMeta
}