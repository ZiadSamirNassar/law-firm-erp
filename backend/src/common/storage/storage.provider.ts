/** Injection token for the active StorageProvider. */
export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');

/** Thrown by providers on any storage failure (never contains URLs or keys of the service). */
export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StorageError';
  }
}

/** Contract every storage backend (cloud now, local disk later) must implement. */
export interface StorageProvider {
  /** True when all required env variables exist. */
  isConfigured(): boolean;
  /** Stores a file under `key`. @throws StorageError */
  upload(key: string, data: Buffer, contentType: string): Promise<void>;
  /** Removes the file under `key`. @throws StorageError */
  delete(key: string): Promise<void>;
  /** Returns a temporary access URL for `key`. @throws StorageError */
  getSignedUrl(key: string, expiresInSeconds: number): Promise<string>;
}