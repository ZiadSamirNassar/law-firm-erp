import { useState, type SyntheticEvent } from 'react'
import { getErrorDetails, getErrorMessage } from '../../../api/axios'
import { usersApi } from '../../../api/users.api'
import { Alert } from '../../../components/Alert'
import { Button } from '../../../components/Button'
import { Input } from '../../../components/Input'
import { Modal } from '../../../components/Modal'
import { Select } from '../../../components/Select'
import { ROLE_LABELS, USER_ROLES, type User, type UserRole } from '../../../types'

interface UserFormModalProps {
  mode: 'create' | 'edit'
  /** Required in edit mode. */
  user?: User
  currentUserId: number
  onClose: () => void
  onSaved: (message: string) => void
}

/** Create (POST /users) or edit (PATCH /users/:id) a user. */
export function UserFormModal({ mode, user, currentUserId, onClose, onSaved }: UserFormModalProps) {
  const isEdit = mode === 'edit'
  // The API rejects an admin suspending/demoting their own account, so lock those fields.
  const isSelf = isEdit && user?.id === currentUserId

  const [name, setName] = useState(user?.name ?? '')
  const [userName, setUserName] = useState(user?.user_name ?? '')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>(user?.role ?? 'LAWYER')
  const [isActive, setIsActive] = useState(user?.is_active ?? true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [details, setDetails] = useState<string[]>([])

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setDetails([])

    if (!name.trim()) {
      setError('الاسم مطلوب')
      return
    }
    if (!isEdit) {
      if (!userName.trim()) {
        setError('اسم المستخدم مطلوب')
        return
      }
      if (password.length < 8 || password.length > 72) {
        setError('كلمة المرور يجب أن تكون بين 8 و72 حرفاً')
        return
      }
    }

    setLoading(true)
    try {
      if (isEdit && user) {
        await usersApi.update(user.id, { name: name.trim(), role, is_active: isActive })
        onSaved('تم تحديث بيانات الموظف بنجاح')
      } else {
        await usersApi.create({
          name: name.trim(),
          user_name: userName.trim(),
          password,
          role,
          is_active: isActive,
        })
        onSaved('تمت إضافة الموظف بنجاح')
      }
    } catch (err) {
      setError(getErrorMessage(err))
      setDetails(getErrorDetails(err))
      setLoading(false)
    }
  }

  return (
    <Modal title={isEdit ? 'تعديل بيانات الموظف' : 'إضافة موظف جديد'} onClose={onClose} busy={loading}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <Alert message={error} details={details} />}

        <Input label="الاسم الكامل" value={name} onChange={(e) => setName(e.target.value)} />

        {!isEdit && (
          <>
            <Input
              label="اسم المستخدم"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              autoComplete="off"
              dir="ltr"
            />
            <Input
              label="كلمة المرور"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              hint="من 8 إلى 72 حرفاً"
              dir="ltr"
            />
          </>
        )}

        <Select
          label="الصلاحية"
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole)}
          disabled={isSelf}
          hint={isSelf ? 'لا يمكنك تغيير صلاحية حسابك الشخصي' : undefined}
        >
          {USER_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </Select>

        <label className="flex min-h-11 items-center gap-3 text-base text-slate-900">
          <input
            type="checkbox"
            checked={isActive}
            disabled={isSelf}
            onChange={(e) => setIsActive(e.target.checked)}
            className="size-5 accent-amber-600"
          />
          الحساب مفعّل
        </label>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            إلغاء
          </Button>
          <Button type="submit" loading={loading}>
            {isEdit ? 'حفظ التعديلات' : 'إضافة'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}