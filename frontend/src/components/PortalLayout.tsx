import { LogOut, Scale } from 'lucide-react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { ROLE_LABELS } from '../types'
import { Badge } from './Badge'
import { Button } from './Button'
import { useLocation } from 'react-router-dom'
/**
 * Authenticated layout.
 * Mobile (< sm): compact h-14 header with ONLY the title/logo and a compact logout button.
 * From sm: also shows the user's name and role badge.
 */
export function PortalLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isWorkspace = pathname.startsWith('/law-firm')

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-50">
      <header className="shrink-0 border-b border-slate-800 bg-slate-900 text-white">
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

      {isWorkspace ? (
        <main className="flex min-h-0 min-w-0 flex-1 flex-col"><Outlet /></main>
      ) : (
        <main key={pathname} className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
          <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6"><Outlet /></div>
        </main>
      )}
    </div>
  )
}