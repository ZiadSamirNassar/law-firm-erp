import { useAuth } from '../../../context/useAuth'
import type { AuditFields } from '../../../types'
import { formatDate } from '../../../utils/format'

export function LastEditor({ record }: { record: AuditFields }) {
  const { user } = useAuth()
  const nameOf = (ref?: { name: string } | null, id?: number | null) =>
    ref?.name ?? (id ? (id === user?.id ? user.name : `مستخدم #${id}`) : '—')
  const editor = nameOf(record.updated_by_user, record.updated_by)

  return (
    <details className="text-sm text-slate-600">
      <summary className="min-h-11 cursor-pointer content-center">
        {editor}
        {record.updated_at && <span className="text-xs"> · {formatDate(record.updated_at)}</span>}
      </summary>
      <p className="text-xs">أنشأه: {nameOf(record.created_by_user, record.created_by)}</p>
      <p className="text-xs">آخر تعديل: {editor}</p>
    </details>
  )
}