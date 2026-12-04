import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { authApi } from '../api/auth.api'
import type { UserRole } from '../types'
import { clearSession, loadSession, saveSession, type Session } from '../utils/session'
import { AuthContext, type AuthContextValue } from './auth-context'

/** Holds { token, user } (mirrored in sessionStorage) and exposes login / logout / role helpers. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => loadSession())

  const login = useCallback(async (user_name: string, password: string) => {
    const res = await authApi.login({ user_name, password })
    const next: Session = { token: res.access_token, user: res.user }
    saveSession(next)
    setSession(next)
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setSession(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      token: session?.token ?? null,
      user: session?.user ?? null,
      isAuthenticated: session !== null,
      login,
      logout,
      hasRole: (roles: readonly UserRole[]) => (session ? roles.includes(session.user.role) : false),
    }),
    [session, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}