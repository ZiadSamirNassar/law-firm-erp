import { Eye, Paperclip, Trash2, Upload, X } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { attachmentsApi } from '../../../api/attachments.api'
import { getErrorMessage } from '../../../api/axios'
import { Alert } from '../../../components/Alert'
import { Button } from '../../../components/Button'
import { ConfirmModal } from '../../../components/ConfirmModal'
import { Input } from '../../../components/Input'
import { Spinner } from '../../../components/Spinner'
import { useAuth } from '../../../context/useAuth'
import type { AttachableType, Attachment } from '../../../types'
import { formatDate } from '../../../utils/format'
import { useLoad } from '../../../utils/useLoad'

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 4 * 1024 * 1024

interface Staged {
  uid: number
  file: File
  name: string
  error: string
}

interface Feedback {
  tone: 'error' | 'success' | 'warning'
  message: string
}

/**
 * Attachments of a CLIENT or POA: list, upload (one request PER file, so front/back of an ID
 * are two requests), temporary view link (10 min) and ADMIN-only delete.
 */
export function AttachmentsSection({ type, id }: { type: AttachableType; id: number }) {
  const { hasRole } = useAuth()
  const isAdmin = hasRole(['ADMIN'])
  const { data, error, loading, reload } = useLoad(() => attachmentsApi.list(type, id), `${type}:${id}`)

  const uid = useRef(0)
  const [staged, setStaged] = useState<Staged[]>([])
  const [uploading, setUploading] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [openUrl, setOpenUrl] = useState('')
  const [viewingId, setViewingId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<Attachment | null>(null)

  const handlePick = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    const rejected: string[] = []
    const accepted: Staged[] = []
    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) rejected.push(`${file.name}: النوع غير مسموح (PDF / JPEG / PNG / WEBP فقط)`)
      else if (file.size > MAX_BYTES) rejected.push(`${file.name}: حجم الملف أكبر من 4MB`)
      else accepted.push({ uid: ++uid.current, file, name: file.name.replace(/\.[^.]+$/, ''), error: '' })
    }
    setStaged((prev) => [...prev, ...accepted])
    setFeedback(rejected.length ? { tone: 'warning', message: rejected.join(' — ') } : null)
  }

  const handleUpload = async () => {
    if (uploading || staged.length === 0) return
    setUploading(true)
    setFeedback(null)
    setStaged((prev) => prev.map((s) => ({ ...s, error: '' })))
    let failed = 0
    for (const s of staged) {
      try {
        await attachmentsApi.upload({
          file: s.file,
          attachable_type: type,
          attachable_id: id,
          document_name: s.name.trim() || undefined,
        })
        setStaged((prev) => prev.filter((x) => x.uid !== s.uid))
      } catch (err) {
        failed++
        setStaged((prev) => prev.map((x) => (x.uid === s.uid ? { ...x, error: getErrorMessage(err) } : x)))
      }
    }
    setUploading(false)
    reload()
    setFeedback(
      failed
        ? { tone: 'warning', message: `تعذر رفع ${failed} ملف، راجع الأخطاء وأعد المحاولة` }
        : { tone: 'success', message: 'تم رفع الملفات بنجاح' },
    )
  }

  const handleView = async (a: Attachment) => {
    if (viewingId !== null) return
    setFeedback(null)
    setOpenUrl('')
    setViewingId(a.id)
    // Open the tab synchronously so the browser does not treat it as a blocked popup.
    const win = window.open('about:blank', '_blank')
    try {
      const full = await attachmentsApi.get(a.id)
      if (!full.url || !full.url.startsWith('https://')) throw new Error('invalid url')
      if (win) {
        win.opener = null
        win.location.href = full.url
      } else {
        setOpenUrl(full.url)
      }
    } catch (err) {
      win?.close()
      setFeedback({ tone: 'error', message: getErrorMessage(err) })
    } finally {
      setViewingId(null)
    }
  }

  const items = data ?? []

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex items-center gap-2">
        <Paperclip className="size-5 text-amber-600" />
        <h2 className="text-lg font-bold text-slate-900">المرفقات</h2>
      </div>

      {feedback && <Alert tone={feedback.tone} message={feedback.message} />}
      {openUrl && (
        <a
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
        >
          فتح الملف (الرابط صالح 10 دقائق)
        </a>
      )}

      {/* Upload */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:p-4">
        <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50">
          <Upload className="size-4" />
          اختيار ملفات
          <input
            type="file"
            multiple
            accept={ALLOWED_TYPES.join(',')}
            className="sr-only"
            disabled={uploading}
            onChange={handlePick}
          />
        </label>
        <p className="text-xs text-slate-600">PDF / JPEG / PNG / WEBP — حتى 4MB للملف. يُرفع كل ملف بطلب مستقل (مثلاً وجه وظهر البطاقة ملفان).</p>

        {staged.map((s) => (
          <div key={s.uid} className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex items-end gap-2">
              <Input
                label={`اسم المستند (${s.file.name})`}
                value={s.name}
                disabled={uploading}
                onChange={(e) => setStaged((prev) => prev.map((x) => (x.uid === s.uid ? { ...x, name: e.target.value } : x)))}
              />
              <button
                type="button"
                aria-label="إزالة"
                disabled={uploading}
                onClick={() => setStaged((prev) => prev.filter((x) => x.uid !== s.uid))}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                <X className="size-5" />
              </button>
            </div>
            {s.error && <Alert message={s.error} />}
          </div>
        ))}

        {staged.length > 0 && (
          <div className="flex flex-col sm:flex-row">
            <Button loading={uploading} onClick={() => void handleUpload()} icon={<Upload className="size-4" />}>
              رفع {staged.length} ملف
            </Button>
          </div>
        )}
      </div>

      {/* List */}
      {error && <Alert message={error} />}
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-slate-600">
          <Spinner className="size-5" />
          جاري تحميل المرفقات...
        </div>
      ) : items.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-600">لا توجد مرفقات</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((a) => (
            <li
              key={a.id}
              className="flex flex-col gap-3 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{a.document_name}</p>
                <p className="text-xs text-slate-600">{formatDate(a.created_at)}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <Button
                  variant="secondary"
                  loading={viewingId === a.id}
                  disabled={viewingId !== null}
                  icon={<Eye className="size-4" />}
                  onClick={() => void handleView(a)}
                >
                  عرض
                </Button>
                {isAdmin && (
                  <Button variant="secondary" icon={<Trash2 className="size-4" />} onClick={() => setDeleting(a)}>
                    حذف
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {deleting && (
        <ConfirmModal
          title="حذف المرفق"
          message={
            <>
              سيتم حذف المرفق <span className="font-bold text-slate-900">{deleting.document_name}</span> (حذف منطقي، يبقى الملف محفوظاً).
            </>
          }
          confirmLabel="حذف"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await attachmentsApi.remove(deleting.id)
            setDeleting(null)
            setFeedback({ tone: 'success', message: 'تم حذف المرفق' })
            reload()
          }}
        />
      )}
    </section>
  )
}