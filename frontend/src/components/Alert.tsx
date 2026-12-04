type AlertTone = 'error' | 'success' | 'warning'

const TONES: Record<AlertTone, string> = {
  error: 'bg-rose-50 text-rose-700 border-rose-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
}

interface AlertProps {
  tone?: AlertTone
  message: string
  details?: string[]
}

export function Alert({ tone = 'error', message, details = [] }: AlertProps) {
  return (
    <div role="alert" className={`rounded-lg border px-4 py-3 text-sm ${TONES[tone]}`}>
      <p className="font-medium">{message}</p>
      {details.length > 0 && (
        <ul className="mt-1 list-disc ps-5 text-xs" dir="ltr">
          {details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </div>
  )
}