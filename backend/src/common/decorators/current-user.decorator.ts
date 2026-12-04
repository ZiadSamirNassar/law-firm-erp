import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '../interfaces/auth-user.interface.js';

/**
 * Parameter decorator that extracts the logged-in user from `request.user`
 * (populated by JwtStrategy after a successful JWT validation).
 *
 * @param data - Optional key of AuthUser (e.g. 'id'); when given only that property is returned.
 * @param ctx - Nest execution context used to reach the underlying HTTP request.
 * @returns The full AuthUser object, or the single requested property.
 * @example
 *   me(@CurrentUser() user: AuthUser) {}
 *   me(@CurrentUser('id') userId: number) {}
 */
export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const user = ctx.switchToHttp().getRequest<{ user?: AuthUser }>().user;
    return data ? user?.[data] : user;
  },
);