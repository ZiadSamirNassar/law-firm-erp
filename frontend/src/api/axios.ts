import axios from 'axios'
import type { ServerErrorBody } from '../types'
import { clearSession, getToken } from '../utils/session'

/** Normalized error thrown by every API call, always carrying an Arabic message. */
export class ApiError extends Error {
  readonly status: number
  readonly details: string[]

  constructor(status: number, message: string, details: string[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

/** Arabic translations for known backend messages. */
const KNOWN_MESSAGES: Record<string, string> = {
  'Invalid username or password': 'اسم المستخدم أو كلمة المرور غير صحيحة',
  'confirm_password does not match new_password': 'تأكيد كلمة المرور لا يطابق كلمة المرور الجديدة',
}

interface RequestContext {
  isLogin: boolean
  isChangePassword: boolean
  /** check-in / check-out / absent: their 409 carries a meaningful Arabic message. */
  isAttendanceAction: boolean
  /** /clients/*: 409 = duplicate identity / conflicting national_id + passport. */
  isClients: boolean
  /** /poas/*: 409 = duplicate (power_letter, power_number, power_date). */
  isPoas: boolean
  /** /attachments/*: 413 / 502 / 503 are file-storage errors. */
  isAttachments: boolean
}

/** Converts a backend error response into an ApiError with an Arabic message. */
function buildApiError(status: number, data: ServerErrorBody | undefined, ctx: RequestContext): ApiError {
  const raw = data?.message
  const messages = Array.isArray(raw) ? raw : raw ? [raw] : []

  switch (status) {
    case 400:
      if (Array.isArray(raw)) {
        return new ApiError(status, 'البيانات المدخلة غير صالحة', raw)
      }
      return new ApiError(status, KNOWN_MESSAGES[raw ?? ''] ?? raw ?? 'تعذر تنفيذ العملية')
    case 401:
      if (ctx.isChangePassword) return new ApiError(status, 'كلمة المرور الحالية غير صحيحة')
      if (ctx.isLogin) return new ApiError(status, KNOWN_MESSAGES['Invalid username or password'])
      return new ApiError(status, 'انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى')
    case 403:
      if (ctx.isLogin) return new ApiError(status, 'هذا الحساب موقوف، يرجى التواصل مع مدير النظام')
      return new ApiError(status, 'ليس لديك صلاحية لتنفيذ هذا الإجراء')
    case 404:
      return new ApiError(status, 'السجل المطلوب غير موجود')
    case 409:
      if (ctx.isAttendanceAction) {
        return new ApiError(status, typeof raw === 'string' ? raw : 'تعذر تنفيذ العملية، حدّث الصفحة وحاول مرة أخرى')
      }
      if (ctx.isClients) {
        return new ApiError(
          status,
          'تعارض: يوجد عميل مسجل بنفس الرقم القومي أو جواز السفر، أو أن الرقمين يخصان عميلين مختلفين',
          messages,
        )
      }
      if (ctx.isPoas) {
        return new ApiError(status, 'تعارض: يوجد توكيل بنفس الرقم والحرف والتاريخ بالفعل (مفعّل أو مؤرشف)', messages)
      }
      return new ApiError(status, 'اسم المستخدم مستخدم بالفعل، اختر اسماً آخر')
    case 413:
      return new ApiError(status, 'حجم الملف أكبر من 4MB')
    case 502:
      if (ctx.isAttachments) return new ApiError(status, 'تعذر الوصول إلى خدمة تخزين الملفات، حاول مرة أخرى لاحقاً')
      return new ApiError(status, 'حدث خطأ في الخادم، حاول مرة أخرى لاحقاً')
    case 503:
      if (ctx.isAttachments || ctx.isClients) {
        return new ApiError(status, 'خدمة تخزين الملفات غير مفعّلة حالياً، يرجى التواصل مع مدير النظام')
      }
      return new ApiError(status, 'خدمة تيليجرام غير مفعّلة حالياً، يرجى التواصل مع مدير النظام')
    default:
      if (status >= 500) return new ApiError(status, 'حدث خطأ في الخادم، حاول مرة أخرى لاحقاً')
      return new ApiError(status, messages[0] ?? 'حدث خطأ غير متوقع')
  }
}

/** Extracts a displayable Arabic message from anything thrown by an API call. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'حدث خطأ غير متوقع'
}

/** Extracts validation detail lines (if any) from anything thrown by an API call. */
export function getErrorDetails(error: unknown): string[] {
  return error instanceof ApiError ? error.details : []
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
  headers: { 'Content-Type': 'application/json' },
})

// Attach the bearer token (from sessionStorage) to every request.
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (!axios.isAxiosError<ServerErrorBody>(error) || !error.response) {
      return Promise.reject(new ApiError(0, 'تعذر الاتصال بالخادم، تحقق من اتصالك بالإنترنت'))
    }

    const { status, data } = error.response
    const url = error.config?.url ?? ''
    const ctx: RequestContext = {
      isLogin: url.includes('/auth/login'),
      isChangePassword: url.includes('/auth/change-password'),
      isAttendanceAction: /\/attendance\/(check-in|check-out|absent)/.test(url),
      isClients: url.startsWith('/clients'),
      isPoas: url.startsWith('/poas'),
      isAttachments: url.startsWith('/attachments'),
    }

    // Expired / invalid token: clear the session and go to /login.
    // login and change-password also return 401 for wrong credentials; those must NOT log the user out.
    if (status === 401 && !ctx.isLogin && !ctx.isChangePassword) {
      clearSession()
      if (window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    }

    // 403 never logs the user out; the caller shows the Arabic message.
    return Promise.reject(buildApiError(status, data, ctx))
  },
)