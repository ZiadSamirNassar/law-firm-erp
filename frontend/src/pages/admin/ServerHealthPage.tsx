import { Activity } from 'lucide-react'
import { ComingSoon } from '../../components/ComingSoon'

const RESERVED_METRICS = ['استهلاك المعالج', 'استهلاك الذاكرة', 'حالة قاعدة البيانات', 'زمن الاستجابة']

/** /admin/server-health — ADMIN-only placeholder reserved for future server metrics. */
export default function ServerHealthPage() {
  return (
    <ComingSoon
      title="مراقبة السيرفر والأداء"
      description="ستعرض هذه الصفحة مؤشرات صحة الخادم وأدائه."
      icon={Activity}
    >
      <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {RESERVED_METRICS.map((m) => (
          <div key={m} className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center sm:p-6">
            <p className="text-sm font-medium text-slate-600">{m}</p>
            <p className="mt-2 text-2xl font-bold text-slate-200">—</p>
          </div>
        ))}
      </div>
    </ComingSoon>
  )
}