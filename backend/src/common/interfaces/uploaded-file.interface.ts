/** Minimal shape of a multer memory-storage file (avoids relying on global Express typings). */
export interface UploadedFileLike {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}