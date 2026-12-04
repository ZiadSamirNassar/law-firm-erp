import { createContext } from 'react'
import type { SessionUser, UserRole } from '../types'

export interface AuthContextValue {
  token: string | null
  user: SessionUser | null
  isAuthenticated: boolean
  login: (user_name: string, password: string) => Promise<void>
  logout: () => void
  hasRole: (roles: readonly UserRole[]) => boolean
}

export const AuthContext = createContext<AuthContextValue | null>(null)