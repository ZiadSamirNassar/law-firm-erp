import type { LucideIcon } from 'lucide-react'
import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface ComingSoonProps {
  title: string
  description: string
  icon: LucideIcon
  /** Text of the gold status badge. Defaults to "قريباً - جاري التطوير". */
  badgeText?: string
  children?: ReactNode
}

/** Shared "coming soon" shell with a back-to-portal button. */
export function ComingSoon({
  title,
  description,
  icon: Icon,
  badgeText = 'قريباً - جاري التطوير',
  children,
}: ComingSoonProps) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          to="/portal"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50"
        >
          <ArrowRight className="size-4" />
          العودة إلى البوابة
        </Link>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          <Icon className="size-8" />
        </div>
        <h1 className="mb-2 text-xl font-bold text-slate-900">{title}</h1>
        <p className="mb-4 text-sm text-slate-600">{description}</p>
        <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
          {badgeText}
        </span>
      </div>

      {children}
    </div>
  )
}