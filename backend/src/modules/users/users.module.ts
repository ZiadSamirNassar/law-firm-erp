import { Module } from '@nestjs/common';
import { DefaultAdminSeeder } from './defult-admin.seeder.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [UsersController],
  providers: [UsersService, DefaultAdminSeeder],
  exports: [UsersService],
})
export class UsersModule {}