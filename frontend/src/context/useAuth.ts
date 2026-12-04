import { useContext } from 'react'
import { AuthContext, type AuthContextValue } from './auth-context'

/** Access the auth state; must be used inside <AuthProvider>. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}