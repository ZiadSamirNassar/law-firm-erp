import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

/** Allows nested routes only for logged-in users; otherwise redirects to /login. */
export function ProtectedRoute() {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <Outlet />
}