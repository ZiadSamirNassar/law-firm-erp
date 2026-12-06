import { Check, Copy, ExternalLink, RefreshCw, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getErrorMessage } from '../../../api/axios'
import { telegramApi } from '../../../api/telegram.api'
import { Alert } from '../../../components/Alert'
import { Badge, type BadgeTone } from '../../../components/Badge'
import { Button } from '../../../components/Button'
import type { TelegramLinkTokenResponse } from '../../../types'

type LinkState = 'loading' | 'linked' | 'unlinked' | 'error'

interface Feedback {
  tone: 'error' | 'success' | 'warning'
  message: string
}

const BADGES: Record<LinkState, { tone: BadgeTone; label: string }> = {
  loading: { tone: 'neutral', label: 'جاري التحقق...' },
  linked: { tone: 'success', label: 'مرتبط' },
  unlinked: { tone: 'warning', label: 'غير مرتبط' },
  error: { tone: 'danger', label: 'تعذر التحقق' },
}

/** Accepts only https links to t.me, so a malformed response can never render a dangerous href. */
function isSafeTelegramLink(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && parsed.hostname === 't.me'
  } catch {
    return false
  }
}

/** Formats the token expiry as a local time (e.g. "٠٣:٢٥ م"), or null if the date is invalid. */
function formatExpiry(iso: string): string | null {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
}

/**
 * Telegram notifications card on /profile.
 * Loads the link status on mount, generates a single-use link on demand,
 * and lets the user re-check the status after pressing Start in Telegram.
 */
export function TelegramSection() {
  const [state, setState] = useState<LinkState>('loading')
  const [link, setLink] = useState<TelegramLinkTokenResponse | null>(null)
  const [generating, setGenerating] = useState(false)
  const [checking, setChecking] = useState(false)
  const [copied, setCopied] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  // Initial status load.
  useEffect(() => {
    let active = true
    telegramApi
      .getStatus()
      .then((res) => {
        if (active) setState(res.telegram_linked ? 'linked' : 'unlinked')
      })
      .catch((err: unknown) => {
        if (!active) return
        setState('error')
        setFeedback({ tone: 'error', message: getErrorMessage(err) })
      })
    return () => {
      active = false
    }
  }, [])

  /** Requests a fresh single-use link (invalidates the previous one on the server). */
  const handleGenerate = async () => {
    setFeedback(null)
    setCopied(false)
    setGenerating(true)
    try {
      const res = await telegramApi.createLinkToken()
      if (!isSafeTelegramLink(res.link_url)) {
        setLink(null)
        setFeedback({ tone: 'error', message: 'تعذر إنشاء رابط ربط صالح، حاول مرة أخرى' })
        return
      }
      setLink(res)
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) })
    } finally {
      setGenerating(false)
    }
  }

  /** Re-checks the status (used after pressing Start in Telegram, or to retry a failed load). */
  const handleCheck = async () => {
    setFeedback(null)
    setChecking(true)
    try {
      const res = await telegramApi.getStatus()
      if (res.telegram_linked) {
        setState('linked')
        setLink(null)
        setFeedback({ tone: 'success', message: 'حسابك مرتبط بتيليجرام وستصلك الإشعارات هناك' })
      } else {
        setState('unlinked')
        if (link) {
          setFeedback({
            tone: 'warning',
            message: 'لم يكتمل الربط بعد. تأكد من الضغط على "ابدأ" داخل تيليجرام ثم حدّث الحالة.',
          })
        }
      }
    } catch (err) {
      setFeedback({ tone: 'error', message: getErrorMessage(err) })
    } finally {
      setChecking(false)
    }
  }

  const handleCopy = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link.link_url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setFeedback({ tone: 'warning', message: 'تعذر نسخ الرابط تلقائياً، اضغط مطولاً على الرابط لنسخه' })
    }
  }

  const badge = BADGES[state]
  const expiry = link ? formatExpiry(link.expires_at) : null
  const linked = state === 'linked'

  const generateLabel = linked
    ? 'إعادة ربط / توليد رابط جديد'
    : link
      ? 'توليد رابط جديد'
      : 'ربط حساب تيليجرام'

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-amber-600">
            <Send className="size-5" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">إشعارات تيليجرام</h2>
        </div>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </div>

      <p className="text-sm text-slate-600">
        {linked
          ? 'حسابك مرتبط بتيليجرام وتصلك التنبيهات والإشعارات الخاصة بالعمل تلقائياً. يمكنك إعادة الربط بحساب تيليجرام آخر عند الحاجة.'
          : 'يتم ربط حسابك بتيليجرام مرة واحدة فقط، وبعدها تصلك التنبيهات والإشعارات الخاصة بالعمل تلقائياً على تيليجرام.'}
      </p>

      {feedback && <Alert tone={feedback.tone} message={feedback.message} />}

      {link && (
        <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <ol className="list-decimal space-y-1 ps-5 text-sm text-slate-600">
            <li>اضغط "فتح تيليجرام" أو انسخ الرابط وافتحه في تيليجرام.</li>
            <li>
              اضغط على زر <strong className="text-slate-900">ابدأ / Start</strong> داخل المحادثة مع البوت.
            </li>
            <li>ارجع إلى هذه الصفحة واضغط "تحديث الحالة".</li>
          </ol>

          {expiry && (
            <p className="text-xs text-slate-600">
              الرابط صالح لمرة واحدة وينتهي الساعة {expiry}. بعد ذلك قم بتوليد رابط جديد.
            </p>
          )}

          <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">
            <bdi dir="ltr" className="block select-all break-all">
              {link.link_url}
            </bdi>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <a
              href={link.link_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              <ExternalLink className="size-4" />
              فتح تيليجرام
            </a>
            <Button
              variant="secondary"
              onClick={handleCopy}
              icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            >
              {copied ? 'تم النسخ' : 'نسخ الرابط'}
            </Button>
            <Button
              variant="secondary"
              onClick={handleCheck}
              loading={checking}
              icon={<RefreshCw className="size-4" />}
            >
              تحديث الحالة
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button
          variant={linked ? 'secondary' : 'primary'}
          onClick={handleGenerate}
          loading={generating}
          disabled={state === 'loading'}
          icon={<Send className="size-4" />}
        >
          {generateLabel}
        </Button>

        {state === 'error' && (
          <Button
            variant="secondary"
            onClick={handleCheck}
            loading={checking}
            icon={<RefreshCw className="size-4" />}
          >
            إعادة المحاولة
          </Button>
        )}
      </div>
    </section>
  )
}