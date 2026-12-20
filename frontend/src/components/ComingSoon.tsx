import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { BackToPortal } from './BackToPortal'

interface ComingSoonProps {
  title: string
  description: string
  icon: LucideIcon
  /** Text of the gold status badge. Defaults to "قريباً - جاري التطوير". */
  badgeText?: string
  /** Show the back-to-portal button (false inside the Law Firm sidebar workspace). Defaults to true. */
  showBack?: boolean
  children?: ReactNode
}

/** Shared "coming soon" shell with an optional back-to-portal button. */
export function ComingSoon({
  title,
  description,
  icon: Icon,
  badgeText = 'قريباً - جاري التطوير',
  showBack = true,
  children,
}: ComingSoonProps) {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {showBack && (
        <div>
          <BackToPortal />
        </div>
      )}

      <div className="mx-auto w-full max-w-xl rounded-xl border border-slate-200 bg-white p-5 text-center sm:p-6">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          <Icon className="size-8" />
        </div>
        <h1 className="mb-2 text-lg font-bold text-slate-900 sm:text-xl">{title}</h1>
        <p className="mb-4 text-sm text-slate-600">{description}</p>
        <span className="inline-block max-w-full rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-medium leading-6 text-amber-700">
          {badgeText}
        </span>
      </div>

      {children}
    </div>
  )
}