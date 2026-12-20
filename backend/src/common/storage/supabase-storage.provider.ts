import { StorageError, type StorageProvider } from './storage.provider.js';

/** Supabase Storage (private bucket) through its REST API using native fetch. */
export class SupabaseStorageProvider implements StorageProvider {
  private static readonly TIMEOUT_MS = 15000;

  constructor(
    private readonly baseUrl: string | undefined,
    private readonly serviceKey: string | undefined,
    private readonly bucket: string | undefined,
  ) {}

  isConfigured(): boolean {
    return !!(this.baseUrl && this.serviceKey && this.bucket);
  }

  async upload(key: string, data: Buffer, contentType: string): Promise<void> {
    await this.request('POST', `/object/${this.bucket}/${this.encodeKey(key)}`, {
      headers: { 'Content-Type': contentType, 'x-upsert': 'false' },
      body: new Uint8Array(data),
    });
  }

  async delete(key: string): Promise<void> {
    await this.request('DELETE', `/object/${this.bucket}/${this.encodeKey(key)}`);
  }

  async getSignedUrl(key: string, expiresInSeconds: number): Promise<string> {
    const res = await this.request('POST', `/object/sign/${this.bucket}/${this.encodeKey(key)}`, {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: expiresInSeconds }),
    });
    const { signedURL } = (await res.json()) as { signedURL?: string };
    if (!signedURL) throw new StorageError('Storage did not return a signed URL');
    return `${this.baseUrl}/storage/v1${signedURL}`;
  }

  private encodeKey(key: string): string {
    return key.split('/').map(encodeURIComponent).join('/');
  }

  /** Performs a call; error messages never include the URL or the service key. */
  private async request(
    method: string,
    path: string,
    init: { headers?: Record<string, string>; body?: BodyInit } = {},
  ): Promise<Response> {
    if (!this.isConfigured()) throw new StorageError('Storage is not configured');
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/storage/v1${path}`, {
        method,
        headers: { Authorization: `Bearer ${this.serviceKey}`, ...init.headers },
        body: init.body,
        signal: AbortSignal.timeout(SupabaseStorageProvider.TIMEOUT_MS),
      });
    } catch (error) {
      throw new StorageError(`Storage ${method} failed (${error instanceof Error ? error.name : 'unknown'})`);
    }
    if (!response.ok) throw new StorageError(`Storage ${method} rejected (HTTP ${response.status})`);
    return response;
  }
}