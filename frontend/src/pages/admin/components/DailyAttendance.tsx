import { History } from 'lucide-react'
import { useEffect, useState } from 'react'
import { attendanceApi } from '../../../api/attendance.api'
import { getErrorMessage } from '../../../api/axios'
import { Alert } from '../../../components/Alert'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { Input } from '../../../components/Input'
import { MapLink } from '../../../components/MapLink'
import { Spinner } from '../../../components/Spinner'
import { ROLE_LABELS, type AttendanceUserInfo, type DailyAttendanceResponse } from '../../../types'
import { formatDay, formatTime12h } from '../../../utils/format'

interface DailyAttendanceProps {
  /** Opens the per-user history for the chosen employee. */
  onSelectUser: (user: AttendanceUserInfo) => void
}

/**
 * "حضور اليوم" tab content: GET /attendance/daily with an optional date filter.
 * Mobile (< md): cards. Desktop (>= md): table.
 */
export function DailyAttendance({ onSelectUser }: DailyAttendanceProps) {
  const [data, setData] = useState<DailyAttendanceResponse | null>(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Empty selectedDate => the server returns today's date.
  useEffect(() => {
    let active = true
    attendanceApi
      .getDaily(selectedDate || undefined)
      .then((res) => {
        if (!active) return
        setData(res)
        setError('')
      })
      .catch((err: unknown) => {
        if (!active) return
        setData(null)
        setError(getErrorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedDate])

  const handleDateChange = (value: string) => {
    setLoading(true)
    setSelectedDate(value)
  }

  const items = data?.items ?? []

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            label="اختر اليوم"
            type="date"
            value={selectedDate || data?.date || ''}
            onChange={(e) => handleDateChange(e.target.value)}
            dir="ltr"
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {selectedDate && (
            <Button variant="secondary" onClick={() => handleDateChange('')}>
              العودة إلى اليوم
            </Button>
          )}
          {data && <Badge tone="navy">{data.total} حضور</Badge>}
        </div>
      </div>

      {error && <Alert message={error} />}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-slate-600">
          <Spinner className="size-5" />
          جاري تحميل الحضور...
        </div>
      ) : data && items.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
          لا توجد تسجيلات حضور في {formatDay(data.date, true)}
        </p>
      ) : data ? (
        <>
          <h2 className="text-base font-bold text-slate-900">حضور {formatDay(data.date, true)}</h2>

          {/* Mobile: card list */}
          <div className="block md:hidden">
            <ul className="flex flex-col gap-3">
              {items.map((r) => (
                <li key={r.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900">{r.user.name}</p>
                      <p className="truncate text-sm text-slate-600">
                        <bdi dir="ltr">{r.user.user_name}</bdi>
                      </p>
                    </div>
                    <Badge tone="neutral">{ROLE_LABELS[r.user.role]}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">الحضور: {formatTime12h(r.check_in_time)}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <MapLink url={r.map_url} />
                    <Button
                      variant="secondary"
                      icon={<History className="size-4" />}
                      onClick={() => onSelectUser(r.user)}
                    >
                      السجل
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Desktop: full table */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">الاسم</th>
                  <th className="px-4 py-3 text-start font-medium">اسم المستخدم</th>
                  <th className="px-4 py-3 text-start font-medium">الصلاحية</th>
                  <th className="px-4 py-3 text-start font-medium">وقت الحضور</th>
                  <th className="px-4 py-3 text-start font-medium">الموقع</th>
                  <th className="px-4 py-3 text-start font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-medium text-slate-900">{r.user.name}</td>
                    <td className="px-4 py-2 text-slate-600">
                      <bdi dir="ltr">{r.user.user_name}</bdi>
                    </td>
                    <td className="px-4 py-2">
                      <Badge tone="neutral">{ROLE_LABELS[r.user.role]}</Badge>
                    </td>
                    <td className="px-4 py-2 text-slate-600">{formatTime12h(r.check_in_time)}</td>
                    <td className="px-4 py-2">
                      <MapLink url={r.map_url} />
                    </td>
                    <td className="px-4 py-2">
                      <Button
                        variant="ghost"
                        compact
                        aria-label={`سجل حضور ${r.user.name}`}
                        icon={<History className="size-4" />}
                        onClick={() => onSelectUser(r.user)}
                      >
                        السجل
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  )
}