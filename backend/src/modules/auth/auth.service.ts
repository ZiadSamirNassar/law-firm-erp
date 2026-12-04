import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { BCRYPT_SALT_ROUNDS, JwtPayload } from '../../common/index.js';
import { UsersRepository } from '../../database/index.js';
import { UserRole } from '../../utils/index.js';
import { ChangePasswordDto, LoginDto } from './dto/index.js';

/** Response body of POST /auth/login. */
export interface LoginResponse {
  access_token: string;
  user: { id: number; name: string; user_name: string; role: UserRole };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Authenticates a user and issues a JWT access token.
   *
   * Process:
   *  1. Find the user by `user_name`.
   *  2. Verify the password with bcrypt (same generic error for unknown user
   *     and wrong password, so usernames cannot be enumerated).
   *  3. Reject suspended accounts (`is_active === false`).
   *  4. Sign a JWT with payload { sub, user_name, role }.
   *
   * @param dto - Login credentials ({ user_name, password }).
   * @returns `{ access_token, user: { id, name, user_name, role } }`.
   * @throws UnauthorizedException - If the user does not exist or the password is wrong.
   * @throws ForbiddenException - If the account is suspended.
   */
  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.usersRepository.findByUserName(dto.user_name);

    const passwordMatches = user
      ? await bcrypt.compare(dto.password, user.password)
      : false;

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid username or password');
    }

    if (!user.is_active) {
      throw new ForbiddenException('This account is suspended');
    }

    const payload: JwtPayload = {
      sub: user.id,
      user_name: user.user_name,
      role: user.role,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      user: {
        id: user.id,
        name: user.name,
        user_name: user.user_name,
        role: user.role,
      },
    };
  }

  /**
   * Lets a logged-in user change their own password.
   *
   * Process:
   *  1. Make sure `confirm_password` matches `new_password`.
   *  2. Load the user by ID.
   *  3. Verify `old_password` against the stored bcrypt hash.
   *  4. Make sure the new password differs from the old one.
   *  5. Hash `new_password` and persist it.
   *
   * @param userId - ID of the logged-in user (from the JWT, via @CurrentUser('id')).
   * @param dto - `{ old_password, new_password, confirm_password }`.
   * @returns `{ message: 'Password changed successfully' }`.
   * @throws BadRequestException - If `confirm_password` does not match `new_password`,
   *   or the new password equals the old one.
   * @throws NotFoundException - If the user no longer exists.
   * @throws UnauthorizedException - If `old_password` is incorrect.
   */
  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    console.log('changePassword service');
    if (dto.new_password !== dto.confirm_password) {
      throw new BadRequestException(
        'confirm_password does not match new_password',
      );
    }

    const user = await this.usersRepository.findById(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const oldMatches = await bcrypt.compare(dto.old_password, user.password);
    if (!oldMatches) {
      throw new UnauthorizedException('Old password is incorrect');
    }

    if (dto.old_password === dto.new_password) {
      throw new BadRequestException(
        'New password must be different from the old password',
      );
    }

    const hashed = await bcrypt.hash(dto.new_password, BCRYPT_SALT_ROUNDS);
    await this.usersRepository.updateById(userId, { password: hashed });

    return { message: 'Password changed successfully' };
  }
}