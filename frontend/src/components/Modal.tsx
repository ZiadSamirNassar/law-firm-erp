import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'

interface ModalProps {
  title: string
  onClose: () => void
  /** While true, the modal cannot be dismissed (e.g. during a request). */
  busy?: boolean
  /** `md` (default, max-w-md) for forms; `lg` (max-w-3xl) for lists/tables. */
  size?: 'md' | 'lg'
  children: ReactNode
}

/** Mobile-friendly modal: 95% width on phones, max-w-md (or 3xl) from sm, scrollable body. Mount conditionally. */
export function Modal({ title, onClose, busy = false, size = 'md', children }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`flex max-h-[90dvh] w-[95%] flex-col rounded-xl bg-white shadow-xl sm:w-full ${size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-md'}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4 py-2 sm:px-6">
          <h2 className="min-w-0 truncate text-lg font-bold text-slate-900">{title}</h2>
          <button
            type="button"
            aria-label="إغلاق"
            disabled={busy}
            onClick={onClose}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-4 sm:p-6">{children}</div>
      </div>
    </div>
  )
}