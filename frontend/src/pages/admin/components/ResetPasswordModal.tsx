import { useState, type SyntheticEvent } from 'react'
import { getErrorDetails, getErrorMessage } from '../../../api/axios'
import { usersApi } from '../../../api/users.api'
import { Alert } from '../../../components/Alert'
import { Button } from '../../../components/Button'
import { Input } from '../../../components/Input'
import { Modal } from '../../../components/Modal'
import type { User } from '../../../types'

interface ResetPasswordModalProps {
  user: User
  onClose: () => void
  onSaved: (message: string) => void
}

/** Admin resets a user's password (PATCH /users/:id/reset-password). */
export function ResetPasswordModal({ user, onClose, onSaved }: ResetPasswordModalProps) {
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [details, setDetails] = useState<string[]>([])

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setDetails([])

    if (newPassword.length < 8 || newPassword.length > 72) {
      setError('كلمة المرور يجب أن تكون بين 8 و72 حرفاً')
      return
    }

    setLoading(true)
    try {
      await usersApi.resetPassword(user.id, { new_password: newPassword })
      onSaved(`تمت إعادة تعيين كلمة مرور "${user.name}" بنجاح`)
    } catch (err) {
      setError(getErrorMessage(err))
      setDetails(getErrorDetails(err))
      setLoading(false)
    }
  }

  return (
    <Modal title="إعادة تعيين كلمة المرور" onClose={onClose} busy={loading}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <p className="text-sm text-slate-600">
          سيتم تعيين كلمة مرور جديدة للموظف <span className="font-bold text-slate-900">{user.name}</span>.
        </p>
        {error && <Alert message={error} details={details} />}

        <Input
          label="كلمة المرور الجديدة"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          autoComplete="new-password"
          hint="من 8 إلى 72 حرفاً"
          dir="ltr"
          autoFocus
        />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            إلغاء
          </Button>
          <Button type="submit" loading={loading}>
            إعادة التعيين
          </Button>
        </div>
      </form>
    </Modal>
  )
}