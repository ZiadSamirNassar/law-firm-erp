import { LogOut, Scale } from 'lucide-react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { ROLE_LABELS } from '../types'
import { Badge } from './Badge'
import { Button } from './Button'

/**
 * Authenticated layout.
 * Mobile (< sm): compact h-14 header with ONLY the title/logo and a compact logout button.
 * From sm: also shows the user's name and role badge.
 */
export function PortalLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50">
      <header className="border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <Link to="/portal" className="flex min-h-11 min-w-0 items-center gap-2 font-bold">
            <Scale className="size-6 shrink-0 text-amber-600" />
            <span className="truncate text-sm sm:text-base">نظام إدارة مكاتب المحاماة</span>
          </Link>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden items-center gap-3 sm:flex">
              <span className="text-sm font-medium">{user?.name}</span>
              {user && <Badge tone="gold">{ROLE_LABELS[user.role]}</Badge>}
            </div>
            <Button
              variant="ghost"
              compact
              className="text-slate-200! hover:bg-slate-800!"
              icon={<LogOut className="size-4" />}
              onClick={handleLogout}
              aria-label="تسجيل الخروج"
            >
              <span className="sm:hidden">خروج</span>
              <span className="hidden sm:inline">تسجيل الخروج</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}