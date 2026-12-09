/** Formats an ISO date string as an Arabic (Egypt) date, e.g. ٤‏/١٢‏/٢٠٢٦. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}


/** Formats a date-only string (YYYY-MM-DD) in Arabic without any timezone shift. */
export function formatDay(day: string, long = false): string {
  const [y, m, d] = day.split('-').map(Number)
  if (!y || !m || !d) return day
  return new Date(y, m - 1, d).toLocaleDateString(
    'ar-EG',
    long
      ? { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
      : { year: 'numeric', month: 'short', day: 'numeric' },
  )
}

/** Formats HH:mm[:ss] (24h) as a 12-hour Arabic time, e.g. "٩:١٥ ص". */
export function formatTime12h(time: string): string {
  const [h, m] = time.split(':').map(Number)
  if (!Number.isInteger(h) || !Number.isInteger(m)) return time
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('ar-EG', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}