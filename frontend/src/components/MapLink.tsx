import { MapPin } from 'lucide-react'

/** Accepts only https Google Maps links, so a malformed response can never render a dangerous href. */
function isSafeMapUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'www.google.com' || parsed.hostname === 'google.com') &&
      parsed.pathname.startsWith('/maps')
    )
  } catch {
    return false
  }
}

/** "عرض الموقع" button that opens the check-in location in Google Maps in a new tab (44px tall). */
export function MapLink({ url, className = '' }: { url: string; className?: string }) {
  if (!isSafeMapUrl(url)) return <span className="text-sm text-slate-600">—</span>
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="عرض الموقع على خرائط جوجل"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 ${className}`}
    >
      <MapPin className="size-4 text-amber-600" />
      عرض الموقع
    </a>
  )
}