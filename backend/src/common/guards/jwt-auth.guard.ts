import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Protects routes with the "jwt" Passport strategy (see JwtStrategy).
 * Requests without a valid `Authorization: Bearer <token>` header get 401.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}