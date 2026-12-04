import type { ReactNode } from 'react'

export type BadgeTone = 'success' | 'warning' | 'danger' | 'gold' | 'navy' | 'neutral'

const TONES: Record<BadgeTone, string> = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  gold: 'bg-amber-50 text-amber-700 border-amber-200',
  navy: 'bg-slate-900 text-white border-slate-900',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
}

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}>
      {children}
    </span>
  )
}