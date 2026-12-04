import { UserRole } from '../../utils/index.js';

/** Claims stored inside the signed JWT access token. */
export interface JwtPayload {
  /** User ID (JWT "subject"). */
  sub: number;
  user_name: string;
  role: UserRole;
}

/** The logged-in user attached to `request.user` by JwtStrategy. */
export interface AuthUser {
  id: number;
  name: string;
  user_name: string;
  role: UserRole;
}