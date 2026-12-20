import { Archive, ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { poasApi } from '../../api/poas.api'
import { Alert } from '../../components/Alert'
import { Button } from '../../components/Button'
import { ConfirmModal } from '../../components/ConfirmModal'
import { Spinner } from '../../components/Spinner'
import { useAuth } from '../../context/useAuth'
import { formatDay } from '../../utils/format'
import { useLoad } from '../../utils/useLoad'
import { AttachmentsSection } from './components/AttachmentsSection'
import { InfoField } from './components/InfoField'
import { partyName } from './poa-utils'

const BACK_LINK =
  'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 sm:w-auto'

/** /law-firm/poas/:id — POA info, parties (registered clients link to their page), attachments; archive (ADMIN). */
export default function PoaDetailPage() {
  const poaId = Number(useParams().id)
  const navigate = useNavigate()
  const { hasRole } = useAuth()
  const { data: poa, error, loading } = useLoad(() => poasApi.get(poaId), String(poaId))
  const [archiving, setArchiving] = useState(false)

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">تفاصيل التوكيل</h1>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link to="/law-firm/poas" className={BACK_LINK}>
            <ArrowRight className="size-4" />
            العودة إلى التوكيلات
          </Link>
          {poa && hasRole(['ADMIN']) && (
            <Button variant="danger" icon={<Archive className="size-4" />} onClick={() => setArchiving(true)}>
              أرشفة
            </Button>
          )}
        </div>
      </div>

      {error && <Alert message={error} />}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-slate-600">
          <Spinner className="size-5" />
          جاري التحميل...
        </div>
      ) : (
        poa && (
          <>
            <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3 sm:p-6">
              <InfoField label="رقم التوكيل">
                <bdi dir="ltr">{poa.power_number}</bdi>
              </InfoField>
              <InfoField label="حرف التوكيل">{poa.power_letter}</InfoField>
              <InfoField label="تاريخ التوكيل">{formatDay(poa.power_date, true)}</InfoField>
            </section>

            <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
              <h2 className="text-lg font-bold text-slate-900">الموكلون</h2>
              {!poa.parties?.length ? (
                <p className="py-2 text-sm text-slate-600">—</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {poa.parties.map((p, i) => (
                    <li key={p.id ?? i}>
                      {p.client_id ? (
                        <Link
                          to={`/law-firm/clients/${p.client_id}`}
                          className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900 hover:border-amber-600"
                        >
                          {partyName(p)}
                          <span className="text-xs font-normal text-slate-600">عميل مسجل</span>
                        </Link>
                      ) : (
                        <div className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900">
                          {partyName(p)}
                          <span className="text-xs font-normal text-slate-600">غير مسجل</span>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <AttachmentsSection type="POA" id={poa.id} />
          </>
        )
      )}

      {archiving && poa && (
        <ConfirmModal
          title="أرشفة التوكيل"
          message="سيتم أرشفة هذا التوكيل. لن يمكن إعادة تسجيل نفس (الحرف، الرقم، التاريخ) لأن المؤرشف يُحتسب ضمن التكرار."
          confirmLabel="أرشفة"
          onClose={() => setArchiving(false)}
          onConfirm={async () => {
            await poasApi.archive(poa.id)
            navigate('/law-firm/poas', { replace: true })
          }}
        />
      )}
    </div>
  )
}