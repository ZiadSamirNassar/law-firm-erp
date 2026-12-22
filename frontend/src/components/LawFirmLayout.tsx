import { ArrowRight, Building2, FileText, Menu, Scale, Users, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Badge } from './Badge'
import { Button } from './Button'
import { useLocation } from 'react-router-dom'

const ITEMS: { to: string; label: string; icon: LucideIcon; soon?: boolean }[] = [
  { to: '/law-firm/clients', label: 'العملاء', icon: Users },
  { to: '/law-firm/poas', label: 'التوكيلات', icon: FileText },
  { to: '/law-firm/cases', label: 'القضايا', icon: Scale, soon: true },
  { to: '/law-firm/companies', label: 'الشركات', icon: Building2, soon: true },
]

const LINK = 'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors'

/**
 * Law Firm workspace (nested inside PortalLayout).
 * Full-bleed: breaks out of PortalLayout's max-w/padding so the sidebar sits flush on the RTL right edge.
 * Below md the sidebar becomes a full-width collapsible block on top.
 */
export function LawFirmLayout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <aside className="max-h-[60%] w-full shrink-0 overflow-y-auto border-b border-slate-200 bg-white p-2 md:max-h-none md:w-64 md:border-b-0 md:border-l">
        <Button
          variant="secondary"
          className="w-full md:hidden"
          icon={<Menu className="size-4" />}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          قائمة مكتب المحاماة
        </Button>

        <nav className={`${open ? 'flex' : 'hidden'} mt-2 flex-col gap-1 md:mt-0 md:flex`}>
          {ITEMS.map(({ to, label, icon: Icon, soon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `${LINK} ${isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`
              }
            >
              <Icon className="size-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              {soon && <Badge tone="warning">قريباً</Badge>}
            </NavLink>
          ))}
          <NavLink to="/portal" className={`${LINK} border-t border-slate-200 text-slate-600 hover:bg-slate-100`}>
            <ArrowRight className="size-4 shrink-0" />
            العودة إلى البوابة
          </NavLink>
        </nav>
      </aside>

      <div key={pathname} className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
        <div className="mx-auto w-full max-w-5xl">
          <Outlet />
        </div>
      </div>
    </div>
  )
}