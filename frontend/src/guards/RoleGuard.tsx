import { ShieldAlert } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import type { UserRole } from '../types'

/** Allows nested routes only for the given roles; others see a permission-denied state (no logout). */
export function RoleGuard({ roles }: { roles: readonly UserRole[] }) {
  const { hasRole } = useAuth()

  if (!hasRole(roles)) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-xl border border-rose-200 bg-white p-6 text-center">
        <ShieldAlert className="mx-auto mb-3 size-10 text-rose-600" />
        <h1 className="mb-2 text-lg font-bold text-slate-900">ليس لديك صلاحية</h1>
        <p className="mb-6 text-sm text-slate-600">هذه الصفحة غير متاحة لصلاحية حسابك.</p>
        <Link
          to="/portal"
          className="inline-flex min-h-11 items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          العودة إلى البوابة
        </Link>
      </div>
    )
  }

  return <Outlet />
}