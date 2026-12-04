import { Outlet } from 'react-router-dom'

/** Layout for unauthenticated pages (login). */
export function PublicLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Outlet />
    </div>
  )
}