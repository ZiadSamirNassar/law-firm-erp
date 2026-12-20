/** Per-file size limit (Vercel serverless bodies are capped at ~4.5MB). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
/** Max files accepted in one request. */
export const MAX_FILES_PER_REQUEST = 10;
/** Accepted MIME types for attachments. */
export const ALLOWED_UPLOAD_MIME_TYPES: readonly string[] = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];