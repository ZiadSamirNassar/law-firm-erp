import { useId, type SelectHTMLAttributes } from 'react'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  hint?: string
}

export function Select({ label, hint, children, className = '', ...rest }: SelectProps) {
  const id = useId()
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-900">
        {label}
      </label>
      <select
        id={id}
        className={`min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20 disabled:bg-slate-100 disabled:text-slate-500 ${className}`}
        {...rest}
      >
        {children}
      </select>
      {hint && <p className="text-xs text-slate-600">{hint}</p>}
    </div>
  )
}