import type { SessionUser } from '../types'

// Session data lives ONLY in sessionStorage (never localStorage).
const TOKEN_KEY = 'access_token'
const USER_KEY = 'user'

export interface Session {
  token: string
  user: SessionUser
}

/** Returns the stored access token, or null when logged out. */
export function getToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY)
}

/** Reads the stored session; returns null if missing or corrupted. */
export function loadSession(): Session | null {
  const token = sessionStorage.getItem(TOKEN_KEY)
  const raw = sessionStorage.getItem(USER_KEY)
  if (!token || !raw) return null
  try {
    return { token, user: JSON.parse(raw) as SessionUser }
  } catch {
    clearSession()
    return null
  }
}

/** Persists the token and the serialized user. */
export function saveSession(session: Session): void {
  sessionStorage.setItem(TOKEN_KEY, session.token)
  sessionStorage.setItem(USER_KEY, JSON.stringify(session.user))
}

/** Removes the token and user from sessionStorage. */
export function clearSession(): void {
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(USER_KEY)
}