import { Clock, KeyRound, Pencil, Plus, Power } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../api/axios'
import { usersApi } from '../../api/users.api'
import { Alert } from '../../components/Alert'
import { BackToPortal } from '../../components/BackToPortal'
import { Badge } from '../../components/Badge'
import { Button } from '../../components/Button'
import { Spinner } from '../../components/Spinner'
import { useAuth } from '../../context/useAuth'
import { ROLE_LABELS, type AttendanceUserInfo, type User } from '../../types'
import { formatDate } from '../../utils/format'
import { DailyAttendance } from './components/DailyAttendance'
import { ResetPasswordModal } from './components/ResetPasswordModal'
import { ToggleActiveModal } from './components/ToggleActiveModal'
import { UserAttendanceModal } from './components/UserAttendanceModal'
import { UserFormModal } from './components/UserFormModal'

type Tab = 'users' | 'attendance'

type ModalState =
  | { type: 'create' }
  | { type: 'edit'; user: User }
  | { type: 'reset'; user: User }
  | { type: 'toggle'; user: User }
  | { type: 'attendance'; user: AttendanceUserInfo }
  | null

const TAB_ACTIVE = 'border-b-2 border-amber-600 font-bold text-slate-900'
const TAB_IDLE = 'font-medium text-slate-600 hover:text-slate-900'

/**
 * /admin/users — ADMIN-only user management + attendance tab.
 * Mobile (< md): card list. Desktop (>= md): full table.
 */
export default function UsersPage() {
  const { user: me } = useAuth()
  const [tab, setTab] = useState<Tab>('users')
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

  // Initial load: state is only set inside promise callbacks (not synchronously in the effect).
  useEffect(() => {
    let active = true
    usersApi
      .list()
      .then((list) => {
        if (!active) return
        setUsers(list)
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
  }, [])

  const closeModal = useCallback(() => setModal(null), [])

  const handleSaved = (message: string) => {
    setModal(null)
    setNotice(message)
    void refresh()
  }

  /** The API rejects an admin suspending their own account, so the toggle is disabled for them. */
  const isSelf = (u: User) => u.id === me?.id

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">إدارة الموظفين والمتابعة</h1>
        <div className="flex flex-col gap-2 sm:flex-row">
          <BackToPortal />
          {tab === 'users' && (
            <Button icon={<Plus className="size-4" />} onClick={() => setModal({ type: 'create' })}>
              إضافة موظف
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div role="tablist" className="flex gap-2 overflow-x-auto border-b border-slate-200">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'users'}
          onClick={() => setTab('users')}
          className={`min-h-11 shrink-0 px-4 text-sm whitespace-nowrap ${tab === 'users' ? TAB_ACTIVE : TAB_IDLE}`}
        >
          الموظفون
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'attendance'}
          onClick={() => setTab('attendance')}
          className={`min-h-11 shrink-0 px-4 text-sm whitespace-nowrap ${tab === 'attendance' ? TAB_ACTIVE : TAB_IDLE}`}
        >
          سجل الحضور والانصراف
        </button>
      </div>

      {tab === 'attendance' ? (
        <DailyAttendance onSelectUser={(u) => setModal({ type: 'attendance', user: u })} />
      ) : (
        <>
          {notice && <Alert tone="success" message={notice} />}
          {error && <Alert message={error} />}

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-slate-600">
              <Spinner className="size-5" />
              جاري تحميل الموظفين...
            </div>
          ) : users.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
              لا يوجد موظفون لعرضهم
            </p>
          ) : (
            <>
              {/* Mobile: card list */}
              <div className="block md:hidden">
                <ul className="flex flex-col gap-3">
                  {users.map((u) => (
                    <li key={u.id} className="rounded-xl border border-slate-200 bg-white p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">{u.name}</p>
                          <p className="truncate text-sm text-slate-600">
                            <bdi dir="ltr">{u.user_name}</bdi>
                          </p>
                        </div>
                        <Badge tone={u.is_active ? 'success' : 'danger'}>{u.is_active ? 'مفعّل' : 'موقوف'}</Badge>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                        <Badge tone={u.role === 'ADMIN' ? 'gold' : 'neutral'}>{ROLE_LABELS[u.role]}</Badge>
                        <span className="text-slate-600">{formatDate(u.created_at)}</span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <Button
                          variant="secondary"
                          icon={<Pencil className="size-4" />}
                          onClick={() => setModal({ type: 'edit', user: u })}
                        >
                          تعديل
                        </Button>
                        <Button
                          variant="secondary"
                          icon={<Power className="size-4" />}
                          disabled={isSelf(u)}
                          onClick={() => setModal({ type: 'toggle', user: u })}
                        >
                          {u.is_active ? 'إيقاف' : 'تفعيل'}
                        </Button>
                        <Button
                          variant="secondary"
                          className="col-span-2"
                          icon={<KeyRound className="size-4" />}
                          onClick={() => setModal({ type: 'reset', user: u })}
                        >
                          إعادة تعيين كلمة المرور
                        </Button>
                        {u.role !== 'ADMIN' && (
                          <Button
                            variant="secondary"
                            className="col-span-2"
                            icon={<Clock className="size-4" />}
                            onClick={() => setModal({ type: 'attendance', user: u })}
                          >
                            سجل الحضور
                          </Button>
                        )}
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
                      <th className="px-4 py-3 text-start font-medium">الحالة</th>
                      <th className="px-4 py-3 text-start font-medium">تاريخ الإنشاء</th>
                      <th className="px-4 py-3 text-start font-medium">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">{u.name}</td>
                        <td className="px-4 py-3 text-slate-600">
                          <bdi dir="ltr">{u.user_name}</bdi>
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
                              compact
                              aria-label={`تعديل ${u.name}`}
                              icon={<Pencil className="size-4" />}
                              onClick={() => setModal({ type: 'edit', user: u })}
                            >
                              تعديل
                            </Button>
                            <Button
                              variant="ghost"
                              compact
                              aria-label={`${u.is_active ? 'إيقاف' : 'تفعيل'} ${u.name}`}
                              icon={<Power className="size-4" />}
                              disabled={isSelf(u)}
                              onClick={() => setModal({ type: 'toggle', user: u })}
                            >
                              {u.is_active ? 'إيقاف' : 'تفعيل'}
                            </Button>
                            <Button
                              variant="ghost"
                              compact
                              aria-label={`إعادة تعيين كلمة مرور ${u.name}`}
                              icon={<KeyRound className="size-4" />}
                              onClick={() => setModal({ type: 'reset', user: u })}
                            >
                              كلمة المرور
                            </Button>
                            {u.role !== 'ADMIN' && (
                              <Button
                                variant="ghost"
                                compact
                                aria-label={`سجل حضور ${u.name}`}
                                icon={<Clock className="size-4" />}
                                onClick={() => setModal({ type: 'attendance', user: u })}
                              >
                                الحضور
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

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
      {modal?.type === 'toggle' && (
        <ToggleActiveModal user={modal.user} onClose={closeModal} onSaved={handleSaved} />
      )}
      {modal?.type === 'attendance' && <UserAttendanceModal user={modal.user} onClose={closeModal} />}
    </div>
  )
}