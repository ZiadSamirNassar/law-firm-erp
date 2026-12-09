import { useCallback, useEffect, useState } from 'react'
import { attendanceApi } from '../../../api/attendance.api'
import { getErrorMessage } from '../../../api/axios'
import { Alert } from '../../../components/Alert'
import { AttendanceRecordsList } from '../../../components/AttendanceRecordsList'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Modal } from '../../../components/Modal'
import { Spinner } from '../../../components/Spinner'
import { ROLE_LABELS, type AttendanceRecord, type AttendanceUserInfo, type PaginationMeta } from '../../../types'
import { mergeById } from '../../../utils/list'

const PAGE_SIZE = 15

interface UserAttendanceModalProps {
  user: AttendanceUserInfo
  onClose: () => void
}

/** Per-user check-in history (GET /attendance/users/:userId, 15 per batch, newest first). Mount conditionally. */
export function UserAttendanceModal({ user, onClose }: UserAttendanceModalProps) {
  const [items, setItems] = useState<AttendanceRecord[]>([])
  const [pagination, setPagination] = useState<PaginationMeta | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [loadMoreError, setLoadMoreError] = useState('')

  useEffect(() => {
    let active = true
    attendanceApi
      .getUserHistory(user.id, { page: 1, limit: PAGE_SIZE })
      .then((res) => {
        if (!active) return
        setItems(res.items)
        setPagination(res.pagination)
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
  }, [user.id])

  const loadMore = useCallback(async () => {
    if (!pagination?.has_more || loadingMore) return
    setLoadingMore(true)
    setLoadMoreError('')
    try {
      const res = await attendanceApi.getUserHistory(user.id, {
        page: pagination.page + 1,
        limit: PAGE_SIZE,
      })
      setItems((prev) => mergeById(prev, res.items))
      setPagination(res.pagination)
    } catch (err) {
      setLoadMoreError(getErrorMessage(err))
    } finally {
      setLoadingMore(false)
    }
  }, [pagination, loadingMore, user.id])

  return (
    <Modal title={`سجل حضور ${user.name}`} onClose={onClose} size="lg">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-bold text-slate-900">{user.name}</span>
          <span className="text-slate-600">
            <bdi dir="ltr">{user.user_name}</bdi>
          </span>
          <Badge tone="neutral">{ROLE_LABELS[user.role]}</Badge>
          {pagination && <Badge tone="navy">{pagination.total} سجل</Badge>}
        </div>

        {error && <Alert message={error} />}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-slate-600">
            <Spinner className="size-5" />
            جاري تحميل السجل...
          </div>
        ) : (
          !error && (
            <AttendanceRecordsList
              records={items}
              hasMore={pagination?.has_more ?? false}
              loadingMore={loadingMore}
              loadError={loadMoreError}
              onLoadMore={() => void loadMore()}
              emptyText="لا توجد سجلات حضور لهذا الموظف"
            />
          )
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            إغلاق
          </Button>
        </div>
      </div>
    </Modal>
  )
}