import { Body, Controller, HttpCode, HttpStatus, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtAuthGuard } from '../../common/index.js';
import type { AuthUser } from '../../common/interfaces/auth-user.interface.js';
import { AuthService, LoginResponse } from './auth.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/index.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * POST /auth/login (public).
   *
   * Validates the body (LoginDto) and delegates to AuthService.login, which
   * checks the password and `is_active`, then signs a JWT.
   *
   * @param dto - `{ user_name, password }`.
   * @returns `{ access_token, user: { id, name, user_name, role } }` with HTTP 200.
   * @throws UnauthorizedException - Invalid username or password.
   * @throws ForbiddenException - Account is suspended.
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.authService.login(dto);
  }

  /**
   * PATCH /auth/change-password (any authenticated user).
   *
   * Protected by JwtAuthGuard. The user ID comes from the token, so a user
   * can only ever change their own password.
   *
   * @param user - The logged-in user extracted by @CurrentUser().
   * @param dto - `{ old_password, new_password, confirm_password }`.
   * @returns `{ message: 'Password changed successfully' }`.
   * @throws UnauthorizedException - Missing/invalid token, or wrong old password.
   * @throws BadRequestException - `confirm_password` differs from `new_password`,
   *   new password equals old password, or validation fails.
   * @throws NotFoundException - The user no longer exists.
   */
  @UseGuards(JwtAuthGuard)
  @Patch('change-password')
  changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    console.log({user, dto});
    return this.authService.changePassword(user.id, dto);
  }
}