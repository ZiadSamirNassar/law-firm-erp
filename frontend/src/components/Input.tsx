import { useId, type InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
}

export function Input({ label, hint, className = '', ...rest }: InputProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-900">
        {label}
      </label>
      <input
        id={id}
        className={`rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/20 disabled:bg-slate-100 disabled:text-slate-500 ${className}`}
        {...rest}
      />
      {hint && <p className="text-xs text-slate-600">{hint}</p>}
    </div>
  )
}