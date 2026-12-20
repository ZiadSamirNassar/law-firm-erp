import { ArrowRight, Building2, FileText, Menu, Scale, Users, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Badge } from './Badge'
import { Button } from './Button'

const ITEMS: { to: string; label: string; icon: LucideIcon; soon?: boolean }[] = [
  { to: '/law-firm/clients', label: 'العملاء', icon: Users },
  { to: '/law-firm/poas', label: 'التوكيلات', icon: FileText },
  { to: '/law-firm/cases', label: 'القضايا', icon: Scale, soon: true },
  { to: '/law-firm/companies', label: 'الشركات', icon: Building2, soon: true },
]

const LINK = 'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors'

/** Law Firm workspace: sidebar from md, collapsible menu button below md. Nested inside PortalLayout. */
export function LawFirmLayout() {
  const [open, setOpen] = useState(false)

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-6">
      <aside className="md:sticky md:top-4 md:w-56 md:shrink-0">
        <div className="rounded-xl border border-slate-200 bg-white p-2">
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
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}