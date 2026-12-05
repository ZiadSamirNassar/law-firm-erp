import { Outlet } from 'react-router-dom'

/** Layout for unauthenticated pages (login). */
export function PublicLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center overflow-x-hidden bg-slate-50 px-4 py-6">
      <Outlet />
    </div>
  )
}