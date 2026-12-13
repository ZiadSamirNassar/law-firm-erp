import { AttendanceStatus, UserRole } from '../../utils/index.js';

/** Basic user info attached to attendance results (never includes a password). */
export interface AttendanceUserInfo {
  id: number;
  name: string;
  user_name: string;
  role: UserRole;
}

/** One daily attendance record as returned by the API. */
export interface AttendanceRecord {
  id: number;
  user_id: number;
  /** YYYY-MM-DD in the server timezone. */
  date: string;
  status: AttendanceStatus;
  /** HH:mm:ss (24h) in the server timezone; null when ABSENT. */
  check_in_time: string | null;
  /** HH:mm:ss (24h) in the server timezone; null until check-out, and always null when ABSENT. */
  check_out_time: string | null;
  /** null when ABSENT. */
  latitude: number | null;
  /** null when ABSENT. */
  longitude: number | null;
  /** Google Maps link; null when there are no coordinates (ABSENT). */
  map_url: string | null;
  created_at: Date;
}

/** Record with its owner (GET /attendance/daily). */
export interface AdminAttendanceRecord extends AttendanceRecord {
  user: AttendanceUserInfo;
}