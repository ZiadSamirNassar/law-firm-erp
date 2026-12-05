import { useState } from 'react'
import { getErrorDetails, getErrorMessage } from '../../../api/axios'
import { usersApi } from '../../../api/users.api'
import { Alert } from '../../../components/Alert'
import { Button } from '../../../components/Button'
import { Modal } from '../../../components/Modal'
import type { User } from '../../../types'

interface ToggleActiveModalProps {
  user: User
  onClose: () => void
  onSaved: (message: string) => void
}

/** Confirms suspending / re-activating a user (PATCH /users/:id with { is_active }). */
export function ToggleActiveModal({ user, onClose, onSaved }: ToggleActiveModalProps) {
  const activating = !user.is_active
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [details, setDetails] = useState<string[]>([])

  const handleConfirm = async () => {
    setError('')
    setDetails([])
    setLoading(true)
    try {
      await usersApi.update(user.id, { is_active: activating })
      onSaved(activating ? `تم تفعيل حساب "${user.name}"` : `تم إيقاف حساب "${user.name}"`)
    } catch (err) {
      setError(getErrorMessage(err))
      setDetails(getErrorDetails(err))
      setLoading(false)
    }
  }

  return (
    <Modal title={activating ? 'تفعيل الحساب' : 'إيقاف الحساب'} onClose={onClose} busy={loading}>
      <div className="flex flex-col gap-4">
        {error && <Alert message={error} details={details} />}
        <p className="text-sm text-slate-600">
          {activating
            ? 'سيتمكن الموظف '
            : 'لن يتمكن الموظف '}
          <span className="font-bold text-slate-900">{user.name}</span>
          {activating ? ' من تسجيل الدخول مرة أخرى.' : ' من تسجيل الدخول حتى يتم تفعيل حسابه مجدداً.'}
        </p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            إلغاء
          </Button>
          <Button variant={activating ? 'primary' : 'danger'} loading={loading} onClick={handleConfirm}>
            {activating ? 'تفعيل' : 'إيقاف'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}