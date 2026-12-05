import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

/** Back-to-portal button: full width on mobile, auto width from sm. */
export function BackToPortal() {
  return (
    <Link
      to="/portal"
      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 sm:w-auto"
    >
      <ArrowRight className="size-4" />
      العودة إلى البوابة
    </Link>
  )
}