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
  onSelectUser: (user: AttendanceUserInfo) => void
}

const DASH = '—'
const time = (value: string | null) => (value ? formatTime12h(value) : DASH)

/** Admin tab: all PRESENT and ABSENT records of one day (default = server today). */
export function DailyAttendance({ onSelectUser }: DailyAttendanceProps) {
  /** '' means "server today". */
  const [selected, setSelected] = useState('')
  const [data, setData] = useState<DailyAttendanceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    attendanceApi
      .getDaily(selected || undefined)
      .then((res) => {
        if (!active) return
        setData(res)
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
  }, [selected])

  const changeDate = (value: string) => {
    if (!value) return
    setLoading(true)
    setSelected(value)
  }

  const backToToday = () => {
    setLoading(true)
    setSelected('')
  }

  const items = data?.items ?? []

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="sm:max-w-xs sm:flex-1">
          <Input
            label="التاريخ"
            type="date"
            value={selected || data?.date || ''}
            onChange={(e) => changeDate(e.target.value)}
            dir="ltr"
          />
        </div>
        <Button variant="secondary" onClick={backToToday} disabled={!selected}>
          العودة إلى اليوم
        </Button>
        {data && <Badge tone="navy">{data.total} سجل</Badge>}
      </div>

      {error && <Alert message={error} />}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-slate-600">
          <Spinner className="size-5" />
          جاري تحميل السجلات...
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
          لا توجد تسجيلات حضور في {data ? formatDay(data.date) : 'هذا اليوم'}
        </p>
      ) : (
        <>
          {/* Mobile: cards */}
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
                    <Badge tone={r.status === 'ABSENT' ? 'danger' : 'success'}>
                      {r.status === 'ABSENT' ? 'غائب' : 'حاضر'}
                    </Badge>
                  </div>

                  <div className="mt-2">
                    <Badge tone="neutral">{ROLE_LABELS[r.user.role]}</Badge>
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

                  <div className="mt-3 grid grid-cols-1 gap-2">
                    {r.map_url && <MapLink url={r.map_url} />}
                    <Button variant="secondary" onClick={() => onSelectUser(r.user)}>
                      السجل
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Desktop: table */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">الاسم</th>
                  <th className="px-4 py-3 text-start font-medium">اسم المستخدم</th>
                  <th className="px-4 py-3 text-start font-medium">الصلاحية</th>
                  <th className="px-4 py-3 text-start font-medium">الحالة</th>
                  <th className="px-4 py-3 text-start font-medium">وقت الحضور</th>
                  <th className="px-4 py-3 text-start font-medium">وقت الانصراف</th>
                  <th className="px-4 py-3 text-start font-medium">الموقع</th>
                  <th className="px-4 py-3 text-start font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{r.user.name}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <bdi dir="ltr">{r.user.user_name}</bdi>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="neutral">{ROLE_LABELS[r.user.role]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={r.status === 'ABSENT' ? 'danger' : 'success'}>
                        {r.status === 'ABSENT' ? 'غائب' : 'حاضر'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{time(r.check_in_time)}</td>
                    <td className="px-4 py-3 text-slate-600">{time(r.check_out_time)}</td>
                    <td className="px-4 py-3">
                      {r.map_url ? <MapLink url={r.map_url} /> : <span className="text-slate-600">{DASH}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Button variant="ghost" compact onClick={() => onSelectUser(r.user)}>
                        السجل
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}