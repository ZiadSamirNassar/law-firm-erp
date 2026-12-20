import { useCallback, useEffect, useState } from 'react'
import { attendanceApi } from '../../api/attendance.api'
import { getErrorMessage } from '../../api/axios'
import { Alert } from '../../components/Alert'
import { AttendanceRecordsList } from '../../components/AttendanceRecordsList'
import { BackToPortal } from '../../components/BackToPortal'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Spinner } from '../../components/Spinner'
import type { AttendanceRecord, PaginationMeta, TodayAttendance } from '../../types'
import { mergeById } from '../../utils/list'
import { CheckInCard } from './components/CheckInCard'

const PAGE_SIZE = 15

/** /attendance — LAWYER / SECRETARY: daily GPS check-in + personal history (15 per batch, newest first). */
export default function AttendancePage() {
  const [today, setToday] = useState<TodayAttendance | null>(null)
  const [items, setItems] = useState<AttendanceRecord[]>([])
  const [pagination, setPagination] = useState<PaginationMeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [loadMoreError, setLoadMoreError] = useState('')

  /** Loads today's status + the first page of history. */
  const refresh = useCallback(async () => {
    try {
      const res = await attendanceApi.getMine({ page: 1, limit: PAGE_SIZE })
      setToday(res.today)
      setItems(res.items)
      setPagination(res.pagination)
      setError('')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load: state is only set inside promise callbacks (not synchronously in the effect).
  useEffect(() => {
    let active = true
    attendanceApi
      .getMine({ page: 1, limit: PAGE_SIZE })
      .then((res) => {
        if (!active) return
        setToday(res.today)
        setItems(res.items)
        setPagination(res.pagination)
        setError('')
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  /** Loads the next batch of 15 and appends it (ids already shown are skipped). */
  const loadMore = useCallback(async () => {
    if (!pagination?.has_more || loadingMore) return
    setLoadingMore(true)
    setLoadMoreError('')
    try {
      const res = await attendanceApi.getMine({ page: pagination.page + 1, limit: PAGE_SIZE })
      setItems((prev) => mergeById(prev, res.items))
      setPagination(res.pagination)
    } catch (err) {
      setLoadMoreError(getErrorMessage(err))
    } finally {
      setLoadingMore(false)
    }
  }, [pagination, loadingMore])

  /**
   * After a check-in, check-out or absence: sync today's card from the returned record
   * and insert/replace that record in the history (a check-out UPDATES an existing row).
   */
  const handleChanged = (record: AttendanceRecord) => {
    const isNew = !items.some((i) => i.id === record.id)
    setToday({
      date: record.date,
      checked_in: record.status === 'PRESENT',
      checked_out: record.status === 'PRESENT' && record.check_out_time !== null,
      absent: record.status === 'ABSENT',
      record,
    })
    setItems((prev) =>
      prev.some((i) => i.id === record.id)
        ? prev.map((i) => (i.id === record.id ? record : i))
        : [record, ...prev],
    )
    if (isNew) setPagination((p) => (p ? { ...p, total: p.total + 1 } : p))
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">تسجيل الحضور والانصراف</h1>
        <BackToPortal />
      </div>

      {error && (
        <div className="flex flex-col gap-3">
          <Alert message={error} />
          <div className="flex flex-col sm:flex-row">
            <Button variant="secondary" onClick={() => void refresh()}>
              إعادة المحاولة
            </Button>
          </div>
        </div>
      )}

      <CheckInCard today={today} onChanged={handleChanged} onConflict={() => void refresh()} />

      <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">سجل حضوري</h2>
          {pagination && <Badge tone="navy">{pagination.total} سجل</Badge>}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-slate-600">
            <Spinner className="size-5" />
            جاري تحميل السجل...
          </div>
        ) : (
          <AttendanceRecordsList
            records={items}
            hasMore={pagination?.has_more ?? false}
            loadingMore={loadingMore}
            loadError={loadMoreError}
            onLoadMore={() => void loadMore()}
            emptyText="لا توجد سجلات حضور بعد"
          />
        )}
      </section>
    </div>
  )
}