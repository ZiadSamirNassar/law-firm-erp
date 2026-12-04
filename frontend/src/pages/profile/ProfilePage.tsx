import { ArrowRight, KeyRound } from 'lucide-react'
import { useState, type SyntheticEvent } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../../api/auth.api'
import { getErrorDetails, getErrorMessage } from '../../api/axios'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { useAuth } from '../../context/useAuth'
import { ROLE_LABELS } from '../../types'
import { TelegramSection } from './components/TelegramSection'

/** /profile — read-only user info + change-password form. */
export default function ProfilePage() {
  const { user } = useAuth()

  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [details, setDetails] = useState<string[]>([])
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setDetails([])
    setSuccess('')

    if (!oldPassword || !newPassword || !confirmPassword) {
      setError('جميع الحقول مطلوبة')
      return
    }
    if (newPassword.length < 8 || newPassword.length > 72) {
      setError('كلمة المرور الجديدة يجب أن تكون بين 8 و72 حرفاً')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('تأكيد كلمة المرور لا يطابق كلمة المرور الجديدة')
      return
    }
    if (newPassword === oldPassword) {
      setError('كلمة المرور الجديدة يجب أن تختلف عن الحالية')
      return
    }

    setLoading(true)
    try {
      await authApi.changePassword({
        old_password: oldPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      })
      setSuccess('تم تغيير كلمة المرور بنجاح')
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(getErrorMessage(err))
      setDetails(getErrorDetails(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">الملف الشخصي</h1>
        <Link
          to="/portal"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50"
        >
          <ArrowRight className="size-4" />
          العودة إلى البوابة
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">بياناتي</h2>
          <Input label="الاسم" value={user?.name ?? ''} readOnly disabled />
          <Input label="اسم المستخدم" value={user?.user_name ?? ''} readOnly disabled dir="ltr" />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-slate-900">الصلاحية</span>
            <div>{user && <Badge tone="gold">{ROLE_LABELS[user.role]}</Badge>}</div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-bold text-slate-900">تغيير كلمة المرور</h2>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && <Alert message={error} details={details} />}
            {success && <Alert tone="success" message={success} />}

            <Input
              label="كلمة المرور الحالية"
              type="password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              autoComplete="current-password"
              dir="ltr"
            />
            <Input
              label="كلمة المرور الجديدة"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              hint="من 8 إلى 72 حرفاً"
              dir="ltr"
            />
            <Input
              label="تأكيد كلمة المرور الجديدة"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              dir="ltr"
            />

            <Button type="submit" loading={loading} icon={<KeyRound className="size-4" />}>
              حفظ كلمة المرور
            </Button>
          </form>
        </section>
        
        <TelegramSection />
      </div>
    </div>
  )
}