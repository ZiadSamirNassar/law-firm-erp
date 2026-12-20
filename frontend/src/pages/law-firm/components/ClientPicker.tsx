import { clientsApi } from '../../../api/clients.api'
import { Alert } from '../../../components/Alert'
import { Input } from '../../../components/Input'
import { Spinner } from '../../../components/Spinner'
import type { Client } from '../../../types'
import { usePagedSearch } from '../../../utils/usePagedSearch'

interface ClientPickerProps {
  /** client ids already used in the POA (shown disabled: no duplicate client_id). */
  excludeIds: number[]
  onSelect: (client: Client) => void
}

/** Search registered clients (name / national_id / passport) and pick one. */
export function ClientPicker({ excludeIds, onSelect }: ClientPickerProps) {
  const { data, error, loading, q, setQ } = usePagedSearch(clientsApi.list, 5)
  const items = data?.items ?? []

  return (
    <div className="flex flex-col gap-2">
      <Input
        label="بحث عن عميل"
        placeholder="الاسم أو الرقم القومي أو جواز السفر"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {error && <Alert message={error} />}
      {loading ? (
        <div className="flex items-center gap-2 py-2 text-sm text-slate-600">
          <Spinner /> جاري البحث...
        </div>
      ) : items.length === 0 ? (
        <p className="py-2 text-sm text-slate-600">لا توجد نتائج</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {items.map((c) => {
            const used = excludeIds.includes(c.id)
            return (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={used}
                  onClick={() => onSelect(c)}
                  className="flex min-h-11 w-full flex-col items-start justify-center rounded-lg border border-slate-200 px-3 py-1.5 text-start text-sm hover:border-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="font-medium text-slate-900">{c.client_name}</span>
                  <span className="text-xs text-slate-600">
                    <bdi dir="ltr">{c.national_id ?? c.passport}</bdi>
                    {used && ' — مضاف بالفعل'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}