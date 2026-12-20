import { Eye, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { clientsApi } from '../../api/clients.api'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { Pagination } from '../../components/Pagination'
import { Spinner } from '../../components/Spinner'
import { usePagedSearch } from '../../utils/usePagedSearch'
import { ClientFormModal, type ClientSavedResult } from './components/ClientFormModal'

const VIEW_LINK =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50'

/** /law-firm/clients — searchable, paginated clients list + create. */
export default function ClientsPage() {
  const navigate = useNavigate()
  const navState = useLocation().state as { notice?: string } | null
  const { data, error, loading, q, setQ, setPage } = usePagedSearch(clientsApi.list)
  const [creating, setCreating] = useState(false)

  const handleSaved = (r: ClientSavedResult) => {
    setCreating(false)
    navigate(`/law-firm/clients/${r.clientId}`, { state: { notice: r.message, tone: r.restored ? 'warning' : 'success' } })
  }

  const items = data?.items ?? []

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">العملاء</h1>
        <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
          إضافة عميل
        </Button>
      </div>

      {navState?.notice && <Alert tone="success" message={navState.notice} />}

      <Input
        label="بحث"
        placeholder="الاسم أو الرقم القومي أو جواز السفر"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      {error && <Alert message={error} />}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-slate-600">
          <Spinner className="size-5" />
          جاري التحميل...
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">
          لا يوجد عملاء مطابقون
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-3 md:hidden">
            {items.map((c) => (
              <li key={c.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="truncate font-bold text-slate-900">{c.client_name}</p>
                <p className="mt-1 text-sm text-slate-600">
                  <bdi dir="ltr">{c.client_phone}</bdi>
                </p>
                <p className="text-sm text-slate-600">
                  {c.national_id ? (
                    <>
                      الرقم القومي: <bdi dir="ltr">{c.national_id}</bdi>
                    </>
                  ) : (
                    <>
                      جواز السفر: <bdi dir="ltr">{c.passport}</bdi>
                    </>
                  )}
                </p>
                <Link to={`/law-firm/clients/${c.id}`} className={`${VIEW_LINK} mt-3 w-full`}>
                  <Eye className="size-4" />
                  عرض
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-start font-medium">الاسم</th>
                  <th className="px-4 py-3 text-start font-medium">الهاتف</th>
                  <th className="px-4 py-3 text-start font-medium">الرقم القومي</th>
                  <th className="px-4 py-3 text-start font-medium">جواز السفر</th>
                  <th className="px-4 py-3 text-start font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{c.client_name}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <bdi dir="ltr">{c.client_phone}</bdi>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{c.national_id ? <bdi dir="ltr">{c.national_id}</bdi> : '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{c.passport ? <bdi dir="ltr">{c.passport}</bdi> : '—'}</td>
                    <td className="px-4 py-3">
                      <Link to={`/law-firm/clients/${c.id}`} className={VIEW_LINK}>
                        <Eye className="size-4" />
                        عرض
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data && <Pagination pagination={data.pagination} onPage={setPage} />}
        </>
      )}

      {creating && <ClientFormModal onClose={() => setCreating(false)} onSaved={handleSaved} />}
    </div>
  )
}