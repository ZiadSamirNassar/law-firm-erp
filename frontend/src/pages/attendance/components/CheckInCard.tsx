import { CheckCircle2, Clock } from 'lucide-react'
import { useState } from 'react'
import { ApiError, getErrorMessage } from '../../../api/axios'
import { attendanceApi } from '../../../api/attendance.api'
import { Alert } from '../../../components/Alert'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { MapLink } from '../../../components/MapLink'
import { Spinner } from '../../../components/Spinner'
import type { AttendanceRecord, TodayAttendance } from '../../../types'
import { formatDay, formatTime12h } from '../../../utils/format'

interface CheckInCardProps {
  /** null while today's status is loading (or failed to load). */
  today: TodayAttendance | null
  /** Called with the saved record after a successful check-in. */
  onCheckedIn: (record: AttendanceRecord) => void
  /** Called after a 409 so the page re-syncs today's status from the server. */
  onAlreadyCheckedIn: () => void
}

type Phase = 'idle' | 'locating' | 'sending'

interface Feedback {
  tone: 'error' | 'success' | 'warning'
  message: string
}

const GEO_ERRORS: Record<number, string> = {
  1: 'تم رفض إذن الموقع. اسمح للمتصفح بالوصول إلى موقعك من إعدادات الموقع ثم حاول مرة أخرى',
  2: 'تعذر تحديد موقعك حالياً. تأكد من تشغيل خدمة الموقع (GPS) ثم حاول مرة أخرى',
  3: 'انتهت مهلة تحديد الموقع. حاول مرة أخرى في مكان بإشارة أفضل',
}

/** Wraps the callback-based Geolocation API in a promise (rejects with a GeolocationPositionError). */
function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    })
  })
}

/** Today's status + the "تسجيل الحضور الآن" button (geolocation → POST /attendance/check-in). */
export function CheckInCard({ today, onCheckedIn, onAlreadyCheckedIn }: CheckInCardProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const checkedIn = today?.checked_in === true
  const busy = phase !== 'idle'

  const handleCheckIn = async () => {
    setFeedback(null)

    if (!('geolocation' in navigator)) {
      setFeedback({ tone: 'error', message: 'متصفحك لا يدعم تحديد الموقع الجغرافي' })
      return
    }

    setPhase('locating')
    let position: GeolocationPosition
    try {
      position = await getPosition()
    } catch (err) {
      const code = (err as GeolocationPositionError).code
      setFeedback({ tone: 'error', message: GEO_ERRORS[code] ?? 'تعذر تحديد موقعك، حاول مرة أخرى' })
      setPhase('idle')
      return
    }

    setPhase('sending')
    try {
      const res = await attendanceApi.checkIn({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      })
      setFeedback({ tone: 'success', message: 'تم تسجيل حضورك بنجاح' })
      onCheckedIn(res.attendance)
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setFeedback({ tone: 'warning', message: err.message })
        onAlreadyCheckedIn()
      } else {
        setFeedback({ tone: 'error', message: getErrorMessage(err) })
      }
    } finally {
      setPhase('idle')
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-amber-600">
            <Clock className="size-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900">حضور اليوم</h2>
            {today && <p className="text-sm text-slate-600">{formatDay(today.date, true)}</p>}
          </div>
        </div>
        {today && (
          <Badge tone={checkedIn ? 'success' : 'warning'}>
            {checkedIn ? 'تم تسجيل الحضور' : 'لم يتم تسجيل الحضور'}
          </Badge>
        )}
      </div>

      {!today && (
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Spinner className="size-5" />
          جاري التحقق من حالة اليوم...
        </div>
      )}

      {feedback && <Alert tone={feedback.tone} message={feedback.message} />}

      {checkedIn && today?.record && (
        <div className="flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <CheckCircle2 className="size-5 shrink-0" />
            سجّلت حضورك الساعة {formatTime12h(today.record.check_in_time)}
          </p>
          <MapLink url={today.record.map_url} />
        </div>
      )}

      <div className="flex flex-col sm:flex-row">
        <Button
          onClick={handleCheckIn}
          loading={busy}
          disabled={!today || checkedIn}
          icon={<Clock className="size-4" />}
        >
          {phase === 'locating'
            ? 'جاري تحديد موقعك...'
            : phase === 'sending'
              ? 'جاري تسجيل الحضور...'
              : checkedIn
                ? 'تم تسجيل حضورك اليوم'
                : 'تسجيل الحضور الآن'}
        </Button>
      </div>

      {!checkedIn && (
        <p className="text-xs text-slate-600">
          سيطلب المتصفح إذن الوصول إلى موقعك. يُسجَّل التاريخ والوقت من السيرفر ولا يمكن تعديلهما.
        </p>
      )}
    </section>
  )
}