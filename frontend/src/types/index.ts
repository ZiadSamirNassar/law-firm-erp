export const USER_ROLES = ['ADMIN', 'LAWYER', 'SECRETARY'] as const
export type UserRole = (typeof USER_ROLES)[number]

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