import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersRepository } from '../../database/index.js';
import type { AuthUser, JwtPayload } from '../interfaces/auth-user.interface.js';

/**
 * Passport strategy that validates the Bearer JWT and loads the user.
 * The user is re-read from the database on every request so that
 * suspended accounts or role changes take effect immediately.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly usersRepository: UsersRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  /**
   * Called by Passport after the token signature and expiry are verified.
   *
   * Process:
   *  1. Load the user referenced by `payload.sub`.
   *  2. Reject if the user no longer exists or `is_active` is false.
   *  3. Return a minimal AuthUser which Passport attaches to `request.user`.
   *
   * @param payload - Decoded JWT claims ({ sub, user_name, role }).
   * @returns The AuthUser (id, name, user_name, role) using the CURRENT DB role.
   * @throws UnauthorizedException - If the account is missing or not active.
   */
  async validate(payload: JwtPayload): Promise<AuthUser> {
    console.log('jwt strategy validate');
    const user = await this.usersRepository.findById(payload.sub);

    if (!user || !user.is_active) {
      throw new UnauthorizedException('Account does not exist or is suspended');
    }

    return {
      id: user.id,
      name: user.name,
      user_name: user.user_name,
      role: user.role,
    };
  }
}