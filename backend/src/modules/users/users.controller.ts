import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthUser, CurrentUser, JwtAuthGuard, Roles, RolesGuard, SafeUser } from '../../common/index.js';
import { UserRole } from '../../utils/index.js';
import { CreateUserDto, ResetPasswordDto, UpdateUserDto } from './dto/index.js';
import { UsersService } from './users.service.js';

/** All routes require a valid JWT AND the ADMIN role. */
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * POST /users (ADMIN) - creates a staff account.
   *
   * @param dto - `{ name, user_name, password, role, is_active? }`.
   * @returns The created user without the password (HTTP 201).
   * @throws ConflictException - Username already used.
   * @throws ForbiddenException - Caller is not an ADMIN.
   */
  @Post()
  create(@Body() dto: CreateUserDto): Promise<SafeUser> {
    return this.usersService.create(dto);
  }

  /**
   * GET /users (ADMIN) - lists all users.
   *
   * @returns Array of users without passwords.
   * @throws ForbiddenException - Caller is not an ADMIN.
   */
  @Get()
  findAll(): Promise<SafeUser[]> {
    return this.usersService.findAll();
  }

  /**
   * PATCH /users/:id (ADMIN) - updates name, role and/or is_active.
   *
   * @param id - Target user ID (parsed to an integer).
   * @param dto - Any of `{ name, role, is_active }`.
   * @param currentUser - The admin making the request.
   * @returns The updated user without the password.
   * @throws NotFoundException - User does not exist.
   * @throws BadRequestException - Admin tried to suspend/demote themselves, or invalid ID.
   * @throws ForbiddenException - Caller is not an ADMIN.
   */
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @CurrentUser() currentUser: AuthUser,
  ): Promise<SafeUser> {
    return this.usersService.update(id, dto, currentUser);
  }

  /**
   * PATCH /users/:id/reset-password (ADMIN) - sets a new password for a user.
   *
   * @param id - Target user ID (parsed to an integer).
   * @param dto - `{ new_password }`.
   * @returns `{ message: 'Password reset successfully' }`.
   * @throws NotFoundException - User does not exist.
   * @throws ForbiddenException - Caller is not an ADMIN.
   */
  @Patch(':id/reset-password')
  resetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResetPasswordDto,
  ): Promise<{ message: string }> {
    return this.usersService.resetPassword(id, dto);
  }
}