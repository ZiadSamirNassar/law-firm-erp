import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

let cachedServer: any;

async function bootstrapServer() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: [
      'http://localhost:5173',
      'https://law-firm-erp-chi.vercel.app',
    ],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // لو عندك أي Global Prefix (زي 'api') سيبه هنا زي ما هو في ملفك الحالي
  // app.setGlobalPrefix('api');

  await app.init();
  return app.getHttpAdapter().getInstance();
}

// للتشغيل المحلي (Local Development)
if (process.env.VERCEL !== '1') {
  async function startLocal() {
    const app = await NestFactory.create(AppModule);
    app.enableCors({
      origin: [
        'http://localhost:5173',
        'https://law-firm-erp-chi.vercel.app',
      ],
      credentials: true,
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.listen(process.env.PORT ?? 3000);
  }
  startLocal();
}

// للتشغيل على Vercel Serverless
export default async function handler(req: any, res: any) {
  if (!cachedServer) {
    cachedServer = await bootstrapServer();
  }
  return cachedServer(req, res);
}