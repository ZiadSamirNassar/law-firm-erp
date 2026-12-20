import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseStorageProvider } from './supabase-storage.provider.js';
import { STORAGE_PROVIDER } from './storage.provider.js';

/**
 * Chooses the provider from STORAGE_DRIVER (default `supabase`).
 * A `local` driver will be added here when the app moves to the firm's own server.
 */
@Module({
  providers: [
    {
      provide: STORAGE_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const driver = config.get<string>('STORAGE_DRIVER') ?? 'supabase';
        if (driver === 'supabase') {
          return new SupabaseStorageProvider(
            config.get<string>('SUPABASE_URL')?.replace(/\/+$/, ''),
            config.get<string>('SUPABASE_SERVICE_KEY'),
            config.get<string>('SUPABASE_BUCKET'),
          );
        }
        throw new Error(`Unsupported STORAGE_DRIVER "${driver}"`);
      },
    },
  ],
  exports: [STORAGE_PROVIDER],
})
export class StorageModule {}