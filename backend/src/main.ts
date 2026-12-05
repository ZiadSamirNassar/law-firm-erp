import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  // Allow cross-origin requests (React frontend)
  app.enableCors({
    origin: [
      'http://localhost:5173',
      'https://law-firm-erp-chi.vercel.app',
    ],
    credentials: true,
  });

  // Global DTO validation: strip unknown props, reject them, auto-transform types
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();