import { Activity, Building2, Clock, Scale, User, Users, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../../components/Badge'
import { useAuth } from '../../context/useAuth'
import type { UserRole } from '../../types'

interface PortalCard {
  to: string
  title: string
  description: string
  icon: LucideIcon
  /** If set, the card is shown only to these roles. Omit for everyone. */
  roles?: readonly UserRole[]
  soon?: boolean
}

const CARDS: PortalCard[] = [
  {
    to: '/litigation',
    title: 'سيستم القضايا',
    description: 'إدارة القضايا والجلسات والتوكيلات والرسوم',
    icon: Scale,
    soon: true,
  },
  {
    to: '/corporate',
    title: 'سيستم الشركات',
    description: 'تأسيس الشركات والعقود والجمعيات العمومية',
    icon: Building2,
    soon: true,
  },
  {
    to: '/attendance',
    title: 'تسجيل الحضور والانصراف',
    description: 'سجّل حضورك اليومي بتوقيت السيرفر وموقعك الجغرافي',
    icon: Clock,
    roles: ['LAWYER', 'SECRETARY'],
    soon: true,
  },
  {
    to: '/profile',
    title: 'الملف الشخصي',
    description: 'بياناتك الشخصية وتغيير كلمة المرور',
    icon: User,
  },
  {
    to: '/admin/users',
    title: 'إدارة الموظفين والمتابعة',
    description: 'إضافة الموظفين وتعديل صلاحياتهم وإعادة تعيين كلمات المرور',
    icon: Users,
    roles: ['ADMIN'],
  },
  {
    to: '/admin/server-health',
    title: 'مراقبة السيرفر والأداء',
    description: 'مؤشرات صحة الخادم وأدائه',
    icon: Activity,
    roles: ['ADMIN'],
    soon: true,
  },
]

/** /portal — hub page: single-column touch-friendly cards on mobile, 2/3 columns from sm/lg. */
export default function PortalPage() {
  const { user, hasRole } = useAuth()
  const cards = CARDS.filter((c) => !c.roles || hasRole(c.roles))

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">مرحباً، {user?.name}</h1>
        <p className="mt-1 text-sm text-slate-600">اختر القسم الذي تريد العمل عليه</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        {cards.map(({ to, title, description, icon: Icon, soon }) => (
          <Link
            key={to}
            to={to}
            className="group flex min-h-11 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-amber-600 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex size-12 items-center justify-center rounded-xl bg-slate-900 text-amber-600">
                <Icon className="size-6" />
              </div>
              {soon && <Badge tone="warning">قريباً</Badge>}
            </div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">{title}</h2>
            <p className="text-sm text-slate-600">{description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}