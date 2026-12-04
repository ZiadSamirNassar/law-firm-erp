import { Clock } from 'lucide-react'
import { ComingSoon } from '../../components/ComingSoon'

/** /attendance — LAWYER / SECRETARY placeholder for GPS-based daily check-in. */
export default function AttendancePage() {
  return (
    <ComingSoon
      title="تسجيل الحضور والانصراف"
      description="سيتم تسجيل حضورك اليومي بتوقيت السيرفر وموقعك الجغرافي."
      icon={Clock}
      badgeText="قريباً - جاري تفعيل تسجيل الحضور والانصراف"
    />
  )
}