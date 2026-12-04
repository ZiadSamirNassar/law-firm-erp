/** Formats an ISO date string as an Arabic (Egypt) date, e.g. ٤‏/١٢‏/٢٠٢٦. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}