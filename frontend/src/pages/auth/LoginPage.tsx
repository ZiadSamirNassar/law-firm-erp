import { Scale } from 'lucide-react'
import { useState, type SyntheticEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { getErrorDetails, getErrorMessage } from '../../api/axios'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { useAuth } from '../../context/useAuth'

/** /login — username + password form; redirects to /portal on success. */
export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()

  const [userName, setUserName] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [details, setDetails] = useState<string[]>([])

  if (isAuthenticated) return <Navigate to="/portal" replace />

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setDetails([])

    if (!userName.trim() || !password) {
      setError('يرجى إدخال اسم المستخدم وكلمة المرور')
      return
    }

    setLoading(true)
    try {
      await login(userName.trim(), password)
      navigate('/portal', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
      setDetails(getErrorDetails(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-xl bg-slate-900 text-amber-600">
          <Scale className="size-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">نظام إدارة مكاتب المحاماة</h1>
        <p className="mt-1 text-sm text-slate-600">سجّل دخولك للمتابعة</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Alert message={error} details={details} />}

        <Input
          label="اسم المستخدم"
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
          autoComplete="username"
          autoFocus
          dir="ltr"
        />
        <Input
          label="كلمة المرور"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          dir="ltr"
        />

        <Button type="submit" loading={loading}>
          {loading ? 'جاري الدخول...' : 'تسجيل الدخول'}
        </Button>
      </form>
    </div>
  )
}