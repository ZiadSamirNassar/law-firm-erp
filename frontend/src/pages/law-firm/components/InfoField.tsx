import type { ReactNode } from 'react'

/** Label + value pair for detail cards. Empty values render "—". */
export function InfoField({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs text-slate-600">{label}</span>
      <span className="min-w-0 break-words text-sm font-medium text-slate-900">{children || '—'}</span>
    </div>
  )
}