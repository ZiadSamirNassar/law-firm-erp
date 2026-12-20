import { Eye, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { poasApi } from '../../api/poas.api'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { Input } from '../../components/Input'
import { Pagination } from '../../components/Pagination'
import { Spinner } from '../../components/Spinner'
import type { Poa } from '../../types'
import { formatDay } from '../../utils/format'
import { usePagedSearch } from '../../utils/usePagedSearch'
import { PoaFormModal } from './components/PoaFormModal'
import { partyName } from './poa-utils'

const VIEW_LINK =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50'

const partiesText = (p: Poa) => (p.parties?.length ? p.parties.map(partyName).join('، ') : '—')

/** /law-firm/poas — searchable, paginated POA list + create. */
export default function PoasPage() {
  const navigate = useNavigate()
  const { data, error, loading, q, setQ, setPage } = usePagedSearch(poasApi.list)
  const [creating, setCreating] = useState(false)
  const items = data?.items ?? []

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">التوكيلات</h1>
        <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
          إضافة توكيل
        </Button>
      </div>

      <Input label="بحث" placeholder="رقم التوكيل أو حرفه" value={q} onChange={(e) => setQ(e.target.value)} />

      {error && <Alert message={error} />}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-slate-600">
          <Spinner className="size-5" />
          جاري التحميل...
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-600">لا توجد توكيلات مطابقة</p>
      ) : (
        <>
          <ul className="flex flex-col gap-3 md:hidden">
            {items.map((p) => (
              <li key={p.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="font-bold text-slate-900">
                  <bdi dir="ltr">{p.power_number}</bdi> — حرف {p.power_letter}
                </p>
                <p className="text-sm text-slate-600">{formatDay(p.power_date)}</p>
                <p className="mt-1 break-words text-sm text-slate-600">{partiesText(p)}</p>
                <Link to={`/law-firm/poas/${p.id}`} className={`${VIEW_LINK} mt-3 w-full`}>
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
                  <th className="px-4 py-3 text-start font-medium">الرقم</th>
                  <th className="px-4 py-3 text-start font-medium">الحرف</th>
                  <th className="px-4 py-3 text-start font-medium">التاريخ</th>
                  <th className="px-4 py-3 text-start font-medium">الموكلون</th>
                  <th className="px-4 py-3 text-start font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <bdi dir="ltr">{p.power_number}</bdi>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.power_letter}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDay(p.power_date)}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-slate-600">{partiesText(p)}</td>
                    <td className="px-4 py-3">
                      <Link to={`/law-firm/poas/${p.id}`} className={VIEW_LINK}>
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

      {creating && <PoaFormModal onClose={() => setCreating(false)} onSaved={(poa) => navigate(`/law-firm/poas/${poa.id}`)} />}
    </div>
  )
}