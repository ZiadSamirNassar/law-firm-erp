import { UserRole } from '../../utils/index.js';

/** A user as returned by the API: never contains the password hash. */
export interface SafeUser {
  id: number;
  name: string;
  user_name: string;
  role: UserRole;
  is_active: boolean;
  telegram_chat_id: string | null;
  created_at: Date;
  updated_at: Date;
}