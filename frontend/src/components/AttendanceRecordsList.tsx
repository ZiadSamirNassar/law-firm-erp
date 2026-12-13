import { useEffect, useRef } from 'react'
import type { AttendanceRecord } from '../types'
import { formatDay, formatTime12h } from '../utils/format'
import { Alert } from './Alert'
import { Badge } from './Badge'
import { Button } from './Button'
import { MapLink } from './MapLink'
import { Spinner } from './Spinner'

interface AttendanceRecordsListProps {
  records: AttendanceRecord[]
  hasMore: boolean
  loadingMore: boolean
  loadError?: string
  onLoadMore: () => void
  emptyText: string
}

const DASH = '—'

function StatusBadge({ status }: { status: AttendanceRecord['status'] }) {
  return status === 'ABSENT' ? <Badge tone="danger">غائب</Badge> : <Badge tone="success">حاضر</Badge>
}

const time = (value: string | null) => (value ? formatTime12h(value) : DASH)

/** Shared history: cards `< md`, table `md+`, infinite scroll + "تحميل المزيد". Handles PRESENT and ABSENT rows. */
export function AttendanceRecordsList({
  records,
  hasMore,
  loadingMore,
  loadError = '',
  onLoadMore,
  emptyText,
}: AttendanceRecordsListProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  // Infinite scroll: load the next batch when the sentinel becomes visible.
  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !hasMore || loadingMore || loadError) return
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) onLoadMore()
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, loadingMore, loadError, onLoadMore])

  if (records.length === 0) {
    return <p className="py-10 text-center text-sm text-slate-600">{emptyText}</p>
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Mobile: cards */}
      <div className="block md:hidden">
        <ul className="flex flex-col gap-3">
          {records.map((r) => (
            <li key={r.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-slate-900">{formatDay(r.date)}</p>
                <StatusBadge status={r.status} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-slate-600">الحضور</dt>
                  <dd className="font-medium text-slate-900">{time(r.check_in_time)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-600">الانصراف</dt>
                  <dd className="font-medium text-slate-900">{time(r.check_out_time)}</dd>
                </div>
              </dl>
              {r.map_url && (
                <div className="mt-3">
                  <MapLink url={r.map_url} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Desktop: table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
        <table className="w-full text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 text-start font-medium">التاريخ</th>
              <th className="px-4 py-3 text-start font-medium">الحالة</th>
              <th className="px-4 py-3 text-start font-medium">وقت الحضور</th>
              <th className="px-4 py-3 text-start font-medium">وقت الانصراف</th>
              <th className="px-4 py-3 text-start font-medium">الموقع</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {records.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">{formatDay(r.date)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status} />
                </td>
                <td className="px-4 py-3 text-slate-600">{time(r.check_in_time)}</td>
                <td className="px-4 py-3 text-slate-600">{time(r.check_out_time)}</td>
                <td className="px-4 py-3">{r.map_url ? <MapLink url={r.map_url} /> : <span className="text-slate-600">{DASH}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {loadError && <Alert message={loadError} />}

      {hasMore && (
        <div ref={sentinelRef} className="flex flex-col sm:flex-row sm:justify-center">
          <Button variant="secondary" onClick={onLoadMore} disabled={loadingMore}>
            {loadingMore ? (
              <>
                <Spinner /> جاري التحميل...
              </>
            ) : loadError ? (
              'إعادة المحاولة'
            ) : (
              'تحميل المزيد'
            )}
          </Button>
        </div>
      )}
    </div>
  )
}