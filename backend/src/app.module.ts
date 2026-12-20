import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { SequelizeModule } from '@nestjs/sequelize';
import 'mysql2';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/database.module.js';
import {
  AttachmentsModule,
  AttendanceModule,
  AuthModule,
  CasesModule,
  ClientsModule,
  PowerOfAttorneysModule,
  TelegramModule,
  UsersModule
} from './modules/index.js';

// NOTE: feature modules (clients, attachments, cases) are intentionally not imported yet. They will be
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
    TelegramModule,
    CasesModule,
    PowerOfAttorneysModule,

    // MySQL connection built from DB_HOST, DB_PORT, DB_USER, DB_PASS, DB_NAME
    SequelizeModule.forRootAsync({
      inject: [ConfigService],

      useFactory: (config: ConfigService) => ({
        dialect: 'mysql',
        host: config.get<string>('DB_HOST'),
        port: Number(config.get<string>('DB_PORT') ?? 3306),
        username: config.get<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_DATABASE'),
        dialectOptions:
          config.get<string>('DB_SSL') === 'true'
            ? {
                ssl: {
                  require: true,
                  rejectUnauthorized: true,
                },
              }
            : {},
        autoLoadModels: true,
        synchronize: false,
        retryAttempts: 10,
        retryDelay: 3000,
        pool: { max: 1, min: 0, idle: 10000 },
      }),

    }),

    // Database module (contains all models and repositories)
    DatabaseModule,

  ],
  controllers: [
    AppController,
  ],
  providers: [
    AppService,
  ],
})
export class AppModule { }