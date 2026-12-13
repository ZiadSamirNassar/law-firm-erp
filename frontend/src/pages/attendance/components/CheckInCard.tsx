import { CheckCircle2, Clock, LogOut, UserX } from 'lucide-react'
import { useState } from 'react'
import { attendanceApi } from '../../../api/attendance.api'
import { ApiError, getErrorMessage } from '../../../api/axios'
import { Alert } from '../../../components/Alert'
import { Badge, type BadgeTone } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import { MapLink } from '../../../components/MapLink'
import { Modal } from '../../../components/Modal'
import { Spinner } from '../../../components/Spinner'
import type { AttendanceActionResponse, AttendanceRecord, TodayAttendance } from '../../../types'
import { formatDay, formatTime12h } from '../../../utils/format'

interface CheckInCardProps {
  /** null while today's status is loading (or failed to load). */
  today: TodayAttendance | null
  /** Called with the saved/updated record after a successful check-in, check-out or absence. */
  onChanged: (record: AttendanceRecord) => void
  /** Called after a 409 so the page re-syncs today's status from the server. */
  onConflict: () => void
}

type Phase = 'idle' | 'locating' | 'checkin' | 'checkout' | 'absent'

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

/** Badge text/tone for each of the 4 daily states. */
function getStatusBadge(today: TodayAttendance): { tone: BadgeTone; label: string } {
  if (today.absent) return { tone: 'danger', label: 'تم تسجيل الغياب اليوم' }
  if (today.checked_in && today.checked_out) return { tone: 'success', label: 'تم تسجيل الحضور والانصراف' }
  if (today.checked_in) return { tone: 'success', label: 'تم تسجيل الحضور' }
  return { tone: 'warning', label: 'لم يتم تسجيل الحضور' }
}

/**
 * Today's attendance card. Four states:
 * 1. nothing recorded → check-in (GPS) + absent (with confirmation)
 * 2. checked in → check-out (no GPS)
 * 3. checked in + out → locked
 * 4. absent → locked
 */
export function CheckInCard({ today, onChanged, onConflict }: CheckInCardProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [confirmAbsent, setConfirmAbsent] = useState(false)

  const checkedIn = today?.checked_in === true
  const checkedOut = today?.checked_out === true
  const absent = today?.absent === true
  const notRecorded = !!today && !checkedIn && !absent
  const busy = phase !== 'idle'
  const record = today?.record ?? null

  /** Runs an attendance request; handles success feedback and 409 re-sync. Returns true on success. */
  const submit = async (
    nextPhase: Phase,
    request: () => Promise<AttendanceActionResponse>,
    successMessage: string,
  ): Promise<boolean> => {
    setPhase(nextPhase)
    try {
      const res = await request()
      setFeedback({ tone: 'success', message: successMessage })
      onChanged(res.attendance)
      return true
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setFeedback({ tone: 'warning', message: err.message })
        onConflict()
      } else {
        setFeedback({ tone: 'error', message: getErrorMessage(err) })
      }
      return false
    } finally {
      setPhase('idle')
    }
  }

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

    await submit(
      'checkin',
      () =>
        attendanceApi.checkIn({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      'تم تسجيل حضورك بنجاح',
    )
  }

  const handleCheckOut = async () => {
    setFeedback(null)
    await submit('checkout', () => attendanceApi.checkOut(), 'تم تسجيل انصرافك بنجاح')
  }

  const handleConfirmAbsent = async () => {
    setFeedback(null)
    await submit('absent', () => attendanceApi.markAbsent(), 'تم تسجيل الغياب بنجاح')
    setConfirmAbsent(false)
  }

  const badge = today ? getStatusBadge(today) : null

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
        {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
      </div>

      {!today && (
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Spinner className="size-5" />
          جاري التحقق من حالة اليوم...
        </div>
      )}

      {feedback && <Alert tone={feedback.tone} message={feedback.message} />}

      {checkedIn && record && (
        <div className="flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5 text-sm font-medium text-emerald-700">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="size-5 shrink-0" />
              سجّلت حضورك الساعة {record.check_in_time ? formatTime12h(record.check_in_time) : '—'}
            </p>
            {checkedOut && record.check_out_time && (
              <p className="flex items-center gap-2">
                <LogOut className="size-5 shrink-0" />
                سجّلت انصرافك الساعة {formatTime12h(record.check_out_time)}
              </p>
            )}
          </div>
          {record.map_url && <MapLink url={record.map_url} />}
        </div>
      )}

      {absent && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          <UserX className="size-5 shrink-0" />
          سجّلت غيابك اليوم، ولا يمكن تسجيل الحضور أو الانصراف حتى نهاية اليوم
        </div>
      )}

      {/* State 1: nothing recorded yet */}
      {notRecorded && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button onClick={handleCheckIn} loading={phase === 'locating' || phase === 'checkin'} disabled={busy} icon={<Clock className="size-4" />}>
            {phase === 'locating'
              ? 'جاري تحديد موقعك...'
              : phase === 'checkin'
                ? 'جاري تسجيل الحضور...'
                : 'تسجيل الحضور الآن'}
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => setConfirmAbsent(true)} icon={<UserX className="size-4" />}>
            تسجيل غياب اليوم
          </Button>
        </div>
      )}

      {/* State 2: checked in, not checked out */}
      {checkedIn && !checkedOut && (
        <div className="flex flex-col sm:flex-row">
          <Button onClick={handleCheckOut} loading={phase === 'checkout'} disabled={busy} icon={<LogOut className="size-4" />}>
            {phase === 'checkout' ? 'جاري تسجيل الانصراف...' : 'تسجيل الانصراف'}
          </Button>
        </div>
      )}

      {/* States 3 & 4: locked */}
      {(checkedOut || absent) && (
        <div className="flex flex-col sm:flex-row">
          <Button disabled icon={<CheckCircle2 className="size-4" />}>
            {absent ? 'تم تسجيل الغياب اليوم' : 'تم تسجيل الحضور والانصراف'}
          </Button>
        </div>
      )}

      {notRecorded && (
        <p className="text-xs text-slate-600">
          سيطلب المتصفح إذن الوصول إلى موقعك عند تسجيل الحضور. يُسجَّل التاريخ والوقت من السيرفر ولا يمكن تعديلهما.
        </p>
      )}

      {confirmAbsent && (
        <Modal title="تأكيد تسجيل الغياب" onClose={() => setConfirmAbsent(false)} busy={phase === 'absent'}>
          <div className="flex flex-col gap-4">
            <p className="text-sm text-slate-600">
              سيتم تسجيل <span className="font-bold text-slate-900">غيابك اليوم</span>، ولن تتمكن بعدها من تسجيل
              الحضور أو الانصراف في نفس اليوم. هل أنت متأكد؟
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => setConfirmAbsent(false)} disabled={phase === 'absent'}>
                إلغاء
              </Button>
              <Button variant="danger" loading={phase === 'absent'} onClick={() => void handleConfirmAbsent()}>
                تأكيد الغياب
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}