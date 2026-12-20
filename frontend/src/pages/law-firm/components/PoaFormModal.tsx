import { Plus, Trash2 } from 'lucide-react'
import { useRef, useState, type SyntheticEvent } from 'react'
import { getErrorDetails, getErrorMessage } from '../../../api/axios'
import { poasApi } from '../../../api/poas.api'
import { Alert } from '../../../components/Alert'
import { Button } from '../../../components/Button'
import { Input } from '../../../components/Input'
import { Modal } from '../../../components/Modal'
import type { Poa, PoaPartyPayload } from '../../../types'
import { ClientPicker } from './ClientPicker'

interface PartyRow {
  uid: number
  kind: 'client' | 'guest'
  client: { id: number; name: string } | null
  guest: string
}

/** Create a POA (POST /poas). ≥ 1 party; each party is EXACTLY one of registered client / guest name; no repeated client. */
export function PoaFormModal({ onClose, onSaved }: { onClose: () => void; onSaved: (poa: Poa) => void }) {
  const uid = useRef(1)
  const [number, setNumber] = useState('')
  const [letter, setLetter] = useState('')
  const [date, setDate] = useState('')
  const [parties, setParties] = useState<PartyRow[]>([{ uid: 1, kind: 'client', client: null, guest: '' }])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [details, setDetails] = useState<string[]>([])

  const patch = (id: number, p: Partial<PartyRow>) =>
    setParties((prev) => prev.map((r) => (r.uid === id ? { ...r, ...p } : r)))

  const usedIds = parties.flatMap((p) => (p.client ? [p.client.id] : []))

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (loading) return
    setError('')
    setDetails([])

    if (!number.trim() || !letter.trim() || !date) {
      setError('رقم التوكيل وحرفه وتاريخه مطلوبة')
      return
    }

    const payload: PoaPartyPayload[] = []
    for (const p of parties) {
      if (p.kind === 'client') {
        if (!p.client) {
          setError('اختر عميلاً مسجلاً لكل طرف، أو حوّل الطرف إلى اسم نصي')
          return
        }
        payload.push({ client_id: p.client.id })
      } else {
        if (!p.guest.trim()) {
          setError('اكتب اسم الموكل غير المسجل')
          return
        }
        payload.push({ guest_client_name: p.guest.trim() })
      }
    }
    if (payload.length === 0) {
      setError('يجب إضافة موكل واحد على الأقل')
      return
    }
    if (new Set(usedIds).size !== usedIds.length) {
      setError('لا يمكن تكرار نفس العميل في التوكيل')
      return
    }

    setLoading(true)
    try {
      const poa = await poasApi.create({
        power_number: number.trim(),
        power_letter: letter.trim(),
        power_date: date,
        parties: payload,
      })
      onSaved(poa)
    } catch (err) {
      setError(getErrorMessage(err))
      setDetails(getErrorDetails(err))
      setLoading(false)
    }
  }

  return (
    <Modal title="إضافة توكيل" size="lg" onClose={onClose} busy={loading}>
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
        {error && <Alert message={error} details={details} />}

        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="رقم التوكيل" value={number} onChange={(e) => setNumber(e.target.value)} dir="ltr" />
          <Input label="حرف التوكيل" value={letter} onChange={(e) => setLetter(e.target.value)} />
          <Input label="تاريخ التوكيل" type="date" value={date} onChange={(e) => setDate(e.target.value)} dir="ltr" />
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-slate-900">الموكلون</h3>
          {parties.map((p, i) => (
            <div key={p.uid} className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-slate-900">موكل {i + 1}</span>
                {parties.length > 1 && (
                  <button
                    type="button"
                    aria-label="حذف الموكل"
                    onClick={() => setParties((prev) => prev.filter((r) => r.uid !== p.uid))}
                    className="inline-flex size-11 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="size-5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={p.kind === 'client' ? 'primary' : 'secondary'}
                  onClick={() => patch(p.uid, { kind: 'client', guest: '' })}
                >
                  عميل مسجل
                </Button>
                <Button
                  variant={p.kind === 'guest' ? 'primary' : 'secondary'}
                  onClick={() => patch(p.uid, { kind: 'guest', client: null })}
                >
                  اسم نصي
                </Button>
              </div>

              {p.kind === 'guest' ? (
                <Input label="اسم الموكل" value={p.guest} onChange={(e) => patch(p.uid, { guest: e.target.value })} />
              ) : p.client ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm">
                  <span className="min-w-0 truncate font-medium text-emerald-700">{p.client.name}</span>
                  <Button variant="ghost" compact onClick={() => patch(p.uid, { client: null })}>
                    تغيير
                  </Button>
                </div>
              ) : (
                <ClientPicker
                  excludeIds={usedIds}
                  onSelect={(c) => patch(p.uid, { client: { id: c.id, name: c.client_name } })}
                />
              )}
            </div>
          ))}

          <div className="flex flex-col sm:flex-row">
            <Button
              variant="secondary"
              icon={<Plus className="size-4" />}
              onClick={() => setParties((prev) => [...prev, { uid: ++uid.current, kind: 'client', client: null, guest: '' }])}
            >
              إضافة موكل
            </Button>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            إلغاء
          </Button>
          <Button type="submit" loading={loading}>
            حفظ التوكيل
          </Button>
        </div>
      </form>
    </Modal>
  )
}