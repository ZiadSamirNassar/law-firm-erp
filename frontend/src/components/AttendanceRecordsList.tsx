import { useEffect, useRef } from 'react'
import type { AttendanceRecord } from '../types'
import { formatDay, formatTime12h } from '../utils/format'
import { Alert } from './Alert'
import { Button } from './Button'
import { MapLink } from './MapLink'
import { Spinner } from './Spinner'

interface AttendanceRecordsListProps {
  records: AttendanceRecord[]
  hasMore: boolean
  loadingMore: boolean
  /** Arabic error of the last "load more" attempt (shows a retry). */
  loadError?: string
  /** Must be stable (useCallback) so the observer is not recreated on every render. */
  onLoadMore: () => void
  emptyText?: string
}

/**
 * Check-in records: mobile cards (< md) + desktop table (md+), with infinite scroll
 * (IntersectionObserver) and a "تحميل المزيد" fallback button.
 */
export function AttendanceRecordsList({
  records,
  hasMore,
  loadingMore,
  loadError = '',
  onLoadMore,
  emptyText = 'لا توجد سجلات حضور',
}: AttendanceRecordsListProps) {
  const sentinelRef = useRef<HTMLDivElement>(null)

  // Infinite scroll: load the next batch when the sentinel nears the viewport.
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || !hasMore || loadingMore || loadError) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onLoadMore()
      },
      { rootMargin: '200px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasMore, loadingMore, loadError, onLoadMore])

  if (records.length === 0) {
    return <p className="py-10 text-center text-sm text-slate-600">{emptyText}</p>
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Mobile: card list */}
      <div className="block md:hidden">
        <ul className="flex flex-col gap-3">
          {records.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-slate-900">{formatDay(r.date)}</p>
                <p className="text-sm text-slate-600">{formatTime12h(r.check_in_time)}</p>
              </div>
              <MapLink url={r.map_url} className="shrink-0" />
            </li>
          ))}
        </ul>
      </div>

      {/* Desktop: full table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 text-start font-medium">التاريخ</th>
              <th className="px-4 py-3 text-start font-medium">وقت الحضور</th>
              <th className="px-4 py-3 text-start font-medium">الموقع</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {records.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-2 font-medium text-slate-900">{formatDay(r.date, true)}</td>
                <td className="px-4 py-2 text-slate-600">{formatTime12h(r.check_in_time)}</td>
                <td className="px-4 py-2">
                  <MapLink url={r.map_url} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {hasMore && <div ref={sentinelRef} aria-hidden className="h-1" />}

      {loadingMore && (
        <div className="flex items-center justify-center gap-2 py-2 text-sm text-slate-600">
          <Spinner className="size-5" />
          جاري التحميل...
        </div>
      )}

      {loadError && <Alert message={loadError} />}

      {hasMore && !loadingMore && (
        <div className="flex flex-col sm:flex-row sm:justify-center">
          <Button variant="secondary" onClick={onLoadMore}>
            {loadError ? 'إعادة المحاولة' : 'تحميل المزيد'}
          </Button>
        </div>
      )}
    </div>
  )
}