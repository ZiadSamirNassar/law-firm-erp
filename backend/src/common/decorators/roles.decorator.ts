import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../utils/index.js';

/** Metadata key under which the allowed roles are stored. */
export const ROLES_KEY = 'roles';

/**
 * Restricts a controller or route handler to the given roles.
 * Must be combined with JwtAuthGuard + RolesGuard.
 *
 * @param roles - One or more of ADMIN, LAWYER, SECRETARY allowed to access the route.
 * @returns A method/class decorator that stores the roles as route metadata.
 * @example @Roles(UserRole.ADMIN, UserRole.LAWYER)
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);