import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import type { AuthUser } from '../interfaces/auth-user.interface.js';
import { UserRole } from '../../utils/index.js';

/**
 * Role-based access control guard. Must run AFTER JwtAuthGuard
 * (`@UseGuards(JwtAuthGuard, RolesGuard)`) so that `request.user` exists.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  /**
   * Decides whether the current user may access the route.
   *
   * Process:
   *  1. Read the roles set by @Roles() on the handler, falling back to the class.
   *  2. If no roles were declared, allow any authenticated user.
   *  3. Otherwise allow only users whose role is in the list.
   *
   * @param context - Execution context of the current request.
   * @returns `true` when access is granted.
   * @throws ForbiddenException - If the user is missing or their role is not allowed.
   */
  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest<{ user?: AuthUser }>();

    if (!user || !requiredRoles.includes(user.role)) {
      throw new ForbiddenException(
        'You do not have permission to perform this action',
      );
    }

    return true;
  }
}