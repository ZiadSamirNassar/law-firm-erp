import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { SequelizeModule } from '@nestjs/sequelize';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AttachmentsModule } from './modules/attachments/attachments.module.js';
import { AttendanceModule } from './modules/attendance/attendance.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CasesModule } from './modules/cases/cases.module.js';
import { ClientsModule } from './modules/clients/clients.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { DatabaseModule } from './database/database.module.js';

// NOTE: feature modules (auth, users, attendance, clients, attachments,
// notifications, cases) are intentionally not imported yet. They will be
// re-added one by one as each module is built.

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),

    // Global configuration: reads process.env (injected by docker-compose)
    ConfigModule.forRoot({ isGlobal: true }),

    AuthModule,
    UsersModule,
    AttendanceModule,
    ClientsModule,
    AttachmentsModule,
    NotificationsModule,
    CasesModule,

    // MySQL connection built from DB_HOST, DB_PORT, DB_USER, DB_PASS, DB_NAME
    SequelizeModule.forRootAsync({
      inject: [ConfigService],

      useFactory: (config: ConfigService) => ({
        dialect: 'mysql',
        host: config.get<string>('DB_HOST'),
        port: Number(config.get<string>('DB_PORT') ?? 3306),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASS'),
        database: config.get<string>('DB_NAME'),
        dialectOptions: {
          // Dev only: the DB is reachable only inside the private Docker network
          allowPublicKeyRetrieval: true,
        },
        autoLoadModels: true,
        synchronize: true,
        retryAttempts: 10,
        retryDelay: 3000,
      }),

    }),

    // Database module (contains all models and repositories)
    DatabaseModule,

  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }