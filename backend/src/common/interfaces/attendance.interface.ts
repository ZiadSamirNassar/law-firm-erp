import { UserRole } from '../../utils/index.js';

/** One check-in as returned by the API (coordinates are numbers, not DECIMAL strings). */
export interface AttendanceRecord {
  id: number;
  user_id: number;
  /** `YYYY-MM-DD` in the server timezone. */
  date: string;
  /** `HH:mm:ss` in the server timezone. */
  check_in_time: string;
  latitude: number;
  longitude: number;
  /** `https://www.google.com/maps?q=<lat>,<lng>` */
  map_url: string;
  created_at: Date;
}

/** Basic user info attached to attendance results. Never includes the password. */
export interface AttendanceUserInfo {
  id: number;
  name: string;
  user_name: string;
  role: UserRole;
}

/** Check-in record with its owner (admin views). */
export interface AdminAttendanceRecord extends AttendanceRecord {
  user: AttendanceUserInfo;
}