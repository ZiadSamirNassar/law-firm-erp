import { ArrowRight, KeyRound, Pencil, Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '../../api/axios'
import { usersApi } from '../../api/users.api'
import { Alert } from '../../components/Alert'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Spinner } from '../../components/Spinner'
import { useAuth } from '../../context/useAuth'
import { ROLE_LABELS, type User } from '../../types'
import { formatDate } from '../../utils/format'
import { ResetPasswordModal } from './components/ResetPasswordModal'
import { UserFormModal } from './components/UserFormModal'

type ModalState =
  | { type: 'create' }
  | { type: 'edit'; user: User }
  | { type: 'reset'; user: User }
  | null

/** /admin/users — ADMIN-only user management (list, create, edit, reset password). */
export default function UsersPage() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [modal, setModal] = useState<ModalState>(null)

  const refresh = useCallback(async () => {
    try {
      setUsers(await usersApi.list())
      setError('')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const closeModal = useCallback(() => setModal(null), [])

  const handleSaved = (message: string) => {
    setModal(null)
    setNotice(message)
    void refresh()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">إدارة الموظفين والمتابعة</h1>
        <div className="flex gap-2">
          <Link
            to="/portal"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50"
          >
            <ArrowRight className="size-4" />
            العودة إلى البوابة
          </Link>
          <Button icon={<Plus className="size-4" />} onClick={() => setModal({ type: 'create' })}>
            إضافة موظف
          </Button>
        </div>
      </div>

      {/* Tabs: "الموظفون" active; attendance reserved for a future slice */}
      <div className="flex gap-2 border-b border-slate-200">
        <button type="button" className="border-b-2 border-amber-600 px-4 py-2 text-sm font-bold text-slate-900">
          الموظفون
        </button>
        <button
          type="button"
          disabled
          className="flex cursor-not-allowed items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 opacity-70"
        >
          سجل الحضور والانصراف
          <Badge tone="warning">قريباً</Badge>
        </button>
      </div>

      {notice && <Alert tone="success" message={notice} />}
      {error && <Alert message={error} />}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-slate-600">
            <Spinner className="size-5" />
            جاري تحميل الموظفين...
          </div>
        ) : users.length === 0 ? (
          <p className="p-12 text-center text-sm text-slate-600">لا يوجد موظفون لعرضهم</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 text-start font-medium">الاسم</th>
                <th className="px-4 py-3 text-start font-medium">اسم المستخدم</th>
                <th className="px-4 py-3 text-start font-medium">الصلاحية</th>
                <th className="px-4 py-3 text-start font-medium">الحالة</th>
                <th className="px-4 py-3 text-start font-medium">تاريخ الإنشاء</th>
                <th className="px-4 py-3 text-start font-medium">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                  <td className="px-4 py-3 text-slate-600" dir="ltr">
                    <span className="block text-start">{u.user_name}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={u.role === 'ADMIN' ? 'gold' : 'neutral'}>{ROLE_LABELS[u.role]}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={u.is_active ? 'success' : 'danger'}>{u.is_active ? 'مفعّل' : 'موقوف'}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(u.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        className="px-2"
                        aria-label={`تعديل ${u.name}`}
                        icon={<Pencil className="size-4" />}
                        onClick={() => setModal({ type: 'edit', user: u })}
                      >
                        تعديل
                      </Button>
                      <Button
                        variant="ghost"
                        className="px-2"
                        aria-label={`إعادة تعيين كلمة مرور ${u.name}`}
                        icon={<KeyRound className="size-4" />}
                        onClick={() => setModal({ type: 'reset', user: u })}
                      >
                        كلمة المرور
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal?.type === 'create' && me && (
        <UserFormModal mode="create" currentUserId={me.id} onClose={closeModal} onSaved={handleSaved} />
      )}
      {modal?.type === 'edit' && me && (
        <UserFormModal
          mode="edit"
          user={modal.user}
          currentUserId={me.id}
          onClose={closeModal}
          onSaved={handleSaved}
        />
      )}
      {modal?.type === 'reset' && (
        <ResetPasswordModal user={modal.user} onClose={closeModal} onSaved={handleSaved} />
      )}
    </div>
  )
}