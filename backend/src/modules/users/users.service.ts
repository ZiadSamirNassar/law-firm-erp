import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import bcrypt from 'bcrypt';
import type { SafeUser } from '../../common/index.js';
import { AuthUser, BCRYPT_SALT_ROUNDS } from '../../common/index.js';
import { User, UsersRepository } from '../../database/index.js';
import { UserRole } from '../../utils/index.js';
import { CreateUserDto, ResetPasswordDto, UpdateUserDto } from './dto/index.js';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  /**
   * Converts a User model into a plain object without the password hash.
   *
   * @param user - The Sequelize user instance.
   * @returns A SafeUser with exactly the public fields.
   */
  toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      name: user.name,
      user_name: user.user_name,
      role: user.role,
      is_active: user.is_active,
      telegram_chat_id: user.telegram_chat_id ?? null,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };
  }

  /**
   * Creates a new staff account (lawyer, secretary or admin).
   *
   * Process:
   *  1. Ensure `user_name` is not already taken.
   *  2. Hash the password with bcrypt.
   *  3. Persist the user (`is_active` defaults to true; `telegram_chat_id`
   *     starts as null because Telegram is linked later by a separate action).
   *
   * @param dto - `{ name, user_name, password, role, is_active? }`.
   * @returns The created user WITHOUT the password.
   * @throws ConflictException - If `user_name` already exists.
   */
  async create(dto: CreateUserDto): Promise<SafeUser> {
    if (await this.usersRepository.findByUserName(dto.user_name)) {
      throw new ConflictException('This username is already taken');
    }

    const password = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    const user = await this.usersRepository.create({
      name: dto.name,
      user_name: dto.user_name,
      password,
      role: dto.role,
      is_active: dto.is_active ?? true,
      telegram_chat_id: null,
    });

    return this.toSafeUser(user);
  }

  /**
   * Lists every user in the system.
   *
   * @returns All users ordered by ID, without passwords.
   */
  async findAll(): Promise<SafeUser[]> {
    const users = await this.usersRepository.findAll();
    return users.map((user) => this.toSafeUser(user));
  }

  /**
   * Updates a user's name, role and/or active status.
   *
   * Process:
   *  1. Load the target user.
   *  2. Lock-out protection: an admin may not suspend or demote THEIR OWN account.
   *  3. Apply only the fields provided.
   *
   * @param id - ID of the user to update.
   * @param dto - Any of `{ name, role, is_active }`.
   * @param currentUser - The admin performing the request (from the JWT).
   * @returns The updated user WITHOUT the password.
   * @throws NotFoundException - If no user has this ID.
   * @throws BadRequestException - If the admin tries to suspend/demote themselves.
   */
  async update(id: number, dto: UpdateUserDto, currentUser: AuthUser): Promise<SafeUser> {
    const existing = await this.usersRepository.findById(id);
    if (!existing) {
      throw new NotFoundException(`User #${id} not found`);
    }

    if (id === currentUser.id) {
      if (dto.is_active === false) {
        throw new BadRequestException('You cannot suspend your own account');
      }
      if (dto.role !== undefined && dto.role !== UserRole.ADMIN) {
        throw new BadRequestException('You cannot remove your own admin role');
      }
    }

    const updated = await this.usersRepository.updateById(id, {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.role !== undefined && { role: dto.role }),
      ...(dto.is_active !== undefined && { is_active: dto.is_active }),
    });

    if (!updated) {
      throw new NotFoundException(`User #${id} not found`);
    }

    return this.toSafeUser(updated);
  }

  /**
   * Lets an admin set a new password for any user (e.g. forgotten password).
   *
   * Process:
   *  1. Hash the new password with bcrypt.
   *  2. Save it; if no user has this ID, report not found.
   *
   * @param id - ID of the user whose password is reset.
   * @param dto - `{ new_password }`.
   * @returns `{ message: 'Password reset successfully' }`.
   * @throws NotFoundException - If no user has this ID.
   */
  async resetPassword(id: number, dto: ResetPasswordDto): Promise<{ message: string }> {
    const hashed = await bcrypt.hash(dto.new_password, BCRYPT_SALT_ROUNDS);
    const updated = await this.usersRepository.updateById(id, { password: hashed });

    if (!updated) {
      throw new NotFoundException(`User #${id} not found`);
    }

    return { message: 'Password reset successfully' };
  }
}