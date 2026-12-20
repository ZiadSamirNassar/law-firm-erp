import { ArrowRight, Archive, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { clientsApi } from '../../api/clients.api'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { ConfirmModal } from '../../components/ConfirmModal'
import { Spinner } from '../../components/Spinner'
import { useAuth } from '../../context/useAuth'
import { formatDate, formatDay } from '../../utils/format'
import { useLoad } from '../../utils/useLoad'
import { AttachmentsSection } from './components/AttachmentsSection'
import { ClientFormModal, type ClientSavedResult } from './components/ClientFormModal'
import { InfoField } from './components/InfoField'

const BACK_LINK =
  'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 sm:w-auto'

/** /law-firm/clients/:id — client info, POAs, attachments; edit (all roles), archive (ADMIN). */
export default function ClientDetailPage() {
  const clientId = Number(useParams().id)
  const navigate = useNavigate()
  const navState = useLocation().state as { notice?: string; tone?: 'success' | 'warning' } | null
  const { hasRole } = useAuth()
  const isAdmin = hasRole(['ADMIN'])

  const { data, error, loading, reload } = useLoad(() => clientsApi.get(clientId), String(clientId))
  const [modal, setModal] = useState<'edit' | 'archive' | null>(null)
  const [notice, setNotice] = useState(navState?.notice ?? '')
  const [tone, setTone] = useState<'success' | 'warning'>(navState?.tone ?? 'success')

  const handleSaved = (r: ClientSavedResult) => {
    setModal(null)
    setTone(r.restored ? 'warning' : 'success')
    setNotice(r.message)
    reload()
  }

  const client = data?.client

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="min-w-0 truncate text-xl font-bold text-slate-900 sm:text-2xl">{client?.client_name ?? 'تفاصيل العميل'}</h1>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link to="/law-firm/clients" className={BACK_LINK}>
            <ArrowRight className="size-4" />
            العودة إلى العملاء
          </Link>
          {client && (
            <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setModal('edit')}>
              تعديل
            </Button>
          )}
          {client && isAdmin && (
            <Button variant="danger" icon={<Archive className="size-4" />} onClick={() => setModal('archive')}>
              أرشفة
            </Button>
          )}
        </div>
      </div>

      {notice && <Alert tone={tone} message={notice} />}
      {error && <Alert message={error} />}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-slate-600">
          <Spinner className="size-5" />
          جاري التحميل...
        </div>
      ) : (
        client && (
          <>
            <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 sm:p-6">
              <InfoField label="الاسم">{client.client_name}</InfoField>
              <InfoField label="الهاتف">
                <bdi dir="ltr">{client.client_phone}</bdi>
              </InfoField>
              <InfoField label="الرقم القومي">{client.national_id && <bdi dir="ltr">{client.national_id}</bdi>}</InfoField>
              <InfoField label="جواز السفر">{client.passport && <bdi dir="ltr">{client.passport}</bdi>}</InfoField>
              <InfoField label="العنوان">{client.client_address}</InfoField>
              <InfoField label="تاريخ التسجيل">{formatDate(client.created_at)}</InfoField>
            </section>

            <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
              <h2 className="text-lg font-bold text-slate-900">التوكيلات</h2>
              {data.poas.length === 0 ? (
                <p className="py-2 text-sm text-slate-600">لا توجد توكيلات لهذا العميل</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {data.poas.map((p) => (
                    <li key={p.id}>
                      <Link
                        to={`/law-firm/poas/${p.id}`}
                        className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:border-amber-600"
                      >
                        <span className="font-medium text-slate-900">
                          توكيل رقم <bdi dir="ltr">{p.power_number}</bdi> حرف {p.power_letter}
                        </span>
                        <span className="text-slate-600">{formatDay(p.power_date)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <AttachmentsSection type="CLIENT" id={client.id} />
          </>
        )
      )}

      {modal === 'edit' && client && <ClientFormModal client={client} onClose={() => setModal(null)} onSaved={handleSaved} />}
      {modal === 'archive' && client && (
        <ConfirmModal
          title="أرشفة العميل"
          message={
            <>
              سيتم أرشفة العميل <span className="font-bold text-slate-900">{client.client_name}</span> ومرفقاته. تبقى بياناته ظاهرة في
              التوكيلات السابقة ويمكن استعادته بإعادة تسجيل نفس الرقم القومي/الجواز.
            </>
          }
          confirmLabel="أرشفة"
          onClose={() => setModal(null)}
          onConfirm={async () => {
            await clientsApi.archive(client.id)
            navigate('/law-firm/clients', { replace: true, state: { notice: 'تمت أرشفة العميل بنجاح' } })
          }}
        />
      )}
    </div>
  )
}