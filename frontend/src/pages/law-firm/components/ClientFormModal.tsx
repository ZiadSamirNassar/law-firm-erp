import { useState, type SyntheticEvent } from 'react'
import { getErrorDetails, getErrorMessage } from '../../../api/axios'
import { clientsApi } from '../../../api/clients.api'
import { Alert } from '../../../components/Alert'
import { Button } from '../../../components/Button'
import { Input } from '../../../components/Input'
import { Modal } from '../../../components/Modal'
import type { Client } from '../../../types'

export interface ClientSavedResult {
  message: string
  clientId: number
  /** True when an archived client was restored instead of a new one being created. */
  restored: boolean
}

interface ClientFormModalProps {
  /** Present = edit mode. */
  client?: Client
  onClose: () => void
  onSaved: (result: ClientSavedResult) => void
}

const MATCH_LABELS = { national_id: 'الرقم القومي', passport: 'رقم جواز السفر', both: 'الرقم القومي وجواز السفر' } as const

/** Create (POST /clients) or edit (PATCH /clients/:id). Identity rule: national_id OR passport (at least one). */
export function ClientFormModal({ client, onClose, onSaved }: ClientFormModalProps) {
  const [name, setName] = useState(client?.client_name ?? '')
  const [phone, setPhone] = useState(client?.client_phone ?? '')
  const [address, setAddress] = useState(client?.client_address ?? '')
  const [nationalId, setNationalId] = useState(client?.national_id ?? '')
  const [passport, setPassport] = useState(client?.passport ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [details, setDetails] = useState<string[]>([])

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (loading) return
    setError('')
    setDetails([])

    const n = name.trim()
    const ph = phone.trim()
    const addr = address.trim()
    const nid = nationalId.trim()
    const pp = passport.trim()

    if (!n) {
      setError('اسم العميل مطلوب')
      return
    }
    if (!ph) {
      setError('رقم الهاتف مطلوب')
      return
    }
    if (!nid && !pp) {
      setError('يجب إدخال الرقم القومي أو رقم جواز السفر على الأقل')
      return
    }

    setLoading(true)
    try {
      if (client) {
        await clientsApi.update(client.id, {
          client_name: n,
          client_phone: ph,
          client_address: addr || null,
          national_id: nid || null,
          passport: pp || null,
        })
        onSaved({ message: 'تم تحديث بيانات العميل بنجاح', clientId: client.id, restored: false })
      } else {
        const res = await clientsApi.create({
          client_name: n,
          client_phone: ph,
          ...(addr ? { client_address: addr } : {}),
          ...(nid ? { national_id: nid } : {}),
          ...(pp ? { passport: pp } : {}),
        })
        const by = res.matched_by ? MATCH_LABELS[res.matched_by] : 'البيانات'
        const files = res.restored_attachments > 0 ? ` و${res.restored_attachments} مرفق` : ''
        onSaved({
          message: res.restored
            ? `وُجد عميل مؤرشف بنفس ${by} وتمت استعادته مع بياناته${files}. راجع البيانات المحدّثة.`
            : 'تمت إضافة العميل بنجاح',
          clientId: res.client.id,
          restored: res.restored,
        })
      }
    } catch (err) {
      setError(getErrorMessage(err))
      setDetails(getErrorDetails(err))
      setLoading(false)
    }
  }

  return (
    <Modal title={client ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'} onClose={onClose} busy={loading}>
      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
        {error && <Alert message={error} details={details} />}

        <Input label="اسم العميل" value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="رقم الهاتف" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" dir="ltr" />
        <Input label="العنوان (اختياري)" value={address} onChange={(e) => setAddress(e.target.value)} />
        <Input
          label="الرقم القومي"
          value={nationalId}
          onChange={(e) => setNationalId(e.target.value)}
          inputMode="numeric"
          dir="ltr"
          hint="الرقم القومي أو جواز السفر (واحد على الأقل)"
        />
        <Input label="رقم جواز السفر" value={passport} onChange={(e) => setPassport(e.target.value)} dir="ltr" />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            إلغاء
          </Button>
          <Button type="submit" loading={loading}>
            {client ? 'حفظ التعديلات' : 'إضافة'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}