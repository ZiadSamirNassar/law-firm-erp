import { Send } from 'lucide-react'
import { Badge } from '../../../components/Badge'
import { Button } from '../../../components/Button'

/**
 * Telegram notifications card (placeholder).
 * The status is static for now; it will be driven by `telegram_chat_id`
 * and the action wired once the backend linking flow exists.
 */
export function TelegramSection() {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-amber-600">
            <Send className="size-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">إشعارات تيليجرام</h2>
        </div>
        <Badge tone="neutral">غير مرتبط</Badge>
      </div>

      <p className="text-sm text-slate-600">
        يتم ربط حسابك بتيليجرام مرة واحدة فقط، وبعدها تصلك التنبيهات والإشعارات الخاصة بالعمل تلقائياً على تيليجرام.
      </p>

      <div className="flex flex-col sm:flex-row">
        <Button variant="secondary" disabled icon={<Send className="size-4" />}>
          ربط حساب تيليجرام — قريباً
        </Button>
      </div>
    </section>
  )
}