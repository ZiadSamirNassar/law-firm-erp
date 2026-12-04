import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import bcrypt from 'bcrypt';
import { BCRYPT_SALT_ROUNDS } from '../../common/index.js';
import { UsersRepository } from '../../database/index.js';
import { UserRole } from '../../utils/index.js';

@Injectable()
export class DefaultAdminSeeder implements OnModuleInit {
  private readonly logger = new Logger(DefaultAdminSeeder.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly config: ConfigService,
  ) {}

  /**
   * Runs once at application start (after the DB connection is ready).
   *
   * Process:
   *  1. Count users. If there is at least one, do nothing.
   *  2. Otherwise create a default ADMIN. Credentials come from
   *     DEFAULT_ADMIN_USER_NAME / DEFAULT_ADMIN_PASSWORD, falling back to
   *     'admin' / 'Admin@123456'. The password is stored bcrypt-hashed.
   *  3. Log the credentials so the first login is possible.
   *
   * @returns Resolves when seeding is finished or skipped.
   * @throws Error - Any database error is propagated so a broken start is visible.
   */
  async onModuleInit(): Promise<void> {
    const total = await this.usersRepository.count();

    if (total > 0) {
      this.logger.log(`Seeder skipped: ${total} user(s) already exist`);
      return;
    }

    const user_name = this.config.get<string>('DEFAULT_ADMIN_USER_NAME') ?? 'admin';
    const password = this.config.get<string>('DEFAULT_ADMIN_PASSWORD') ?? 'Admin@123456';

    await this.usersRepository.create({
      name: 'System Administrator',
      user_name,
      password: await bcrypt.hash(password, BCRYPT_SALT_ROUNDS),
      role: UserRole.ADMIN,
      is_active: true,
      telegram_chat_id: null,
    });

    this.logger.warn(
      `Default admin created -> user_name: "${user_name}" | password: "${password}" ` +
        `(change it immediately via PATCH /auth/change-password)`,
    );
  }
}