import { LogOut, Scale } from 'lucide-react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { ROLE_LABELS } from '../types'
import { Badge } from './Badge'
import { Button } from './Button'

/** Authenticated layout: navy topbar (brand, user name, role badge, logout) + page content. */
export function PortalLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <Link to="/portal" className="flex items-center gap-2 font-bold">
            <Scale className="size-6 text-amber-600" />
            <span className="hidden sm:inline">نظام إدارة مكاتب المحاماة</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">{user?.name}</span>
            {user && <Badge tone="gold">{ROLE_LABELS[user.role]}</Badge>}
            <Button
              variant="ghost"
              className="!text-slate-200 hover:!bg-slate-800"
              icon={<LogOut className="size-4" />}
              onClick={handleLogout}
            >
              تسجيل الخروج
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl p-6">
        <Outlet />
      </main>
    </div>
  )
}