import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  STORAGE_PROVIDER,
  StorageError,
  type AuthUser,
  type StorageProvider,
  type UploadedFileLike,
} from '../../common/index.js';
import {
  Attachment,
  AttachmentsRepository,
  ClientsRepository,
  PowerOfAttorneysRepository,
} from '../../database/index.js';
import { AttachableType } from '../../utils/index.js';
import type { CreateAttachmentDto } from './dto/index.js';

const SIGNED_URL_TTL_SECONDS = 600;

/** A file already stored in the provider, not yet saved in the database. */
export interface UploadedAttachmentFile {
  document_name: string;
  file_path: string;
}

/** Public shape of an attachment (the storage key is never exposed). */
export interface AttachmentRecord {
  id: number;
  document_name: string;
  attachable_type: AttachableType;
  attachable_id: number;
  created_by: number | null;
  created_at: Date;
}

@Injectable()
export class AttachmentsService {
  private readonly logger = new Logger(AttachmentsService.name);

  constructor(
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
    private readonly attachmentsRepository: AttachmentsRepository,
    private readonly clientsRepository: ClientsRepository,
    private readonly poaRepository: PowerOfAttorneysRepository,
  ) {}

  /**
   * Validates and uploads files to the storage provider (used by Clients and by POST /attachments).
   *
   * Process:
   *  1. Return immediately when there are no files.
   *  2. Fail with 503 when storage is not configured.
   *  3. Validate every MIME type BEFORE uploading anything (no partial uploads for invalid input).
   *  4. Upload sequentially under a random key; on any failure delete the files already uploaded.
   *
   * @param files - Multer memory files.
   * @param names - Optional document names, matched to files by index (default: original file name).
   * @returns One `{ document_name, file_path }` per file, in order. `file_path` is the storage key.
   * @throws ServiceUnavailableException - Storage is not configured.
   * @throws BadRequestException - Unsupported file type.
   * @throws BadGatewayException - The storage provider failed (uploaded files are cleaned up).
   */
  async uploadFiles(files: UploadedFileLike[], names: string[] = []): Promise<UploadedAttachmentFile[]> {
    if (files.length === 0) return [];
    if (!this.storage.isConfigured()) {
      throw new ServiceUnavailableException('File storage is not configured');
    }
    for (const file of files) {
      if (!ALLOWED_UPLOAD_MIME_TYPES.includes(file.mimetype)) {
        throw new BadRequestException(`Unsupported file type: ${file.mimetype}`);
      }
    }

    const uploaded: UploadedAttachmentFile[] = [];
    try {
      for (const [index, file] of files.entries()) {
        const key = `${randomUUID()}${this.extensionOf(file.originalname)}`;
        await this.storage.upload(key, file.buffer, file.mimetype);
        uploaded.push({ document_name: names[index]?.trim() || file.originalname, file_path: key });
      }
    } catch (error) {
      await this.removeFiles(uploaded.map((u) => u.file_path));
      if (error instanceof StorageError) {
        throw new BadGatewayException('Failed to upload the file to storage');
      }
      throw error;
    }
    return uploaded;
  }

  /**
   * Deletes stored files (cleanup after a failed operation). Never throws.
   *
   * @param keys - Storage keys to delete.
   * @returns Resolves when every deletion was attempted (failures are logged as warnings).
   * @throws Nothing.
   */
  async removeFiles(keys: string[]): Promise<void> {
    await Promise.all(
      keys.map((key) =>
        this.storage.delete(key).catch((error: Error) =>
          this.logger.warn(`Cleanup of stored file failed: ${error.message}`),
        ),
      ),
    );
  }

  /**
   * Uploads one file and attaches it to an existing client or POA.
   *
   * Process: checks the file exists, verifies the parent record exists, uploads the file,
   * inserts the row (created_by / updated_by = caller); if the insert fails the file is deleted.
   *
   * @param dto - `{ attachable_type, attachable_id, document_name? }`.
   * @param file - The uploaded file (multipart field `file`).
   * @param user - Authenticated user.
   * @returns `{ message, attachment }`.
   * @throws BadRequestException - Missing file, unsupported type, or parent type not supported yet.
   * @throws NotFoundException - The parent client/POA does not exist or is archived.
   * @throws ServiceUnavailableException - Storage is not configured.
   * @throws BadGatewayException - Storage failure.
   */
  async create(
    dto: CreateAttachmentDto,
    file: UploadedFileLike | undefined,
    user: AuthUser,
  ): Promise<{ message: string; attachment: AttachmentRecord }> {
    if (!file) throw new BadRequestException('file is required');
    await this.assertParentExists(dto.attachable_type, dto.attachable_id);

    const [uploaded] = await this.uploadFiles([file], dto.document_name ? [dto.document_name] : []);
    try {
      const row = await this.attachmentsRepository.create({
        ...uploaded,
        attachable_type: dto.attachable_type,
        attachable_id: dto.attachable_id,
        created_by: user.id,
        updated_by: user.id,
      });
      return { message: 'Attachment uploaded successfully', attachment: this.toRecord(row) };
    } catch (error) {
      await this.removeFiles([uploaded.file_path]);
      throw error;
    }
  }

  /**
   * Lists the active attachments of a client or POA (newest first).
   *
   * @param type - CLIENT or POA.
   * @param id - Parent record ID.
   * @returns Array of attachment records.
   * @throws BadRequestException - Parent type not supported yet.
   * @throws NotFoundException - The parent does not exist or is archived.
   */
  async findByEntity(type: AttachableType, id: number): Promise<AttachmentRecord[]> {
    await this.assertParentExists(type, id);
    const rows = await this.attachmentsRepository.findByEntity(type, id);
    return rows.map((row) => this.toRecord(row));
  }

  /**
   * Returns one attachment with a temporary download URL (valid 10 minutes).
   *
   * @param id - Attachment ID.
   * @returns `{ ...AttachmentRecord, url }`.
   * @throws NotFoundException - Attachment not found or archived.
   * @throws ServiceUnavailableException - Storage is not configured.
   * @throws BadGatewayException - The storage provider failed to sign the URL.
   */
  async findOne(id: number): Promise<AttachmentRecord & { url: string }> {
    const row = await this.attachmentsRepository.findById(id);
    if (!row) throw new NotFoundException(`Attachment #${id} not found`);
    if (!this.storage.isConfigured()) {
      throw new ServiceUnavailableException('File storage is not configured');
    }
    try {
      const url = await this.storage.getSignedUrl(row.file_path, SIGNED_URL_TTL_SECONDS);
      return { ...this.toRecord(row), url };
    } catch (error) {
      if (error instanceof StorageError) throw new BadGatewayException('Failed to create a download link');
      throw error;
    }
  }

  /**
   * Soft-deletes an attachment (ADMIN). The physical file is kept so the record stays auditable.
   *
   * @param id - Attachment ID.
   * @param user - Authenticated admin.
   * @returns `{ message }`.
   * @throws NotFoundException - Attachment not found.
   */
  async remove(id: number, user: AuthUser): Promise<{ message: string }> {
    const row = await this.attachmentsRepository.findById(id);
    if (!row) throw new NotFoundException(`Attachment #${id} not found`);
    await this.attachmentsRepository.markDeleted(row, user.id);
    return { message: 'Attachment deleted successfully' };
  }

  /**
   * Polymorphic parent check (there is no database foreign key).
   *
   * @param type - Attachable type.
   * @param id - Parent ID.
   * @returns Resolves when the parent exists and is active.
   * @throws BadRequestException - CASE / FEE are not supported yet.
   * @throws NotFoundException - The parent does not exist or is archived.
   */
  private async assertParentExists(type: AttachableType, id: number): Promise<void> {
    let exists: boolean;
    if (type === AttachableType.CLIENT) {
      exists = !!(await this.clientsRepository.findById(id));
    } else if (type === AttachableType.POA) {
      exists = !!(await this.poaRepository.findById(id));
    } else {
      throw new BadRequestException(`Attachments for ${type} are not supported yet`);
    }
    if (!exists) throw new NotFoundException(`${type} #${id} not found`);
  }

  /**
   * Extracts a safe lowercase extension (or empty string) from a file name.
   *
   * @param name - Original file name.
   * @returns e.g. `.pdf`, or `''`.
   */
  private extensionOf(name: string): string {
    const match = /\.[a-z0-9]{1,8}$/i.exec(name);
    return match ? match[0].toLowerCase() : '';
  }

  /**
   * Maps a model row to the public shape (no storage key).
   *
   * @param row - Attachment model instance.
   * @returns AttachmentRecord.
   */
  private toRecord(row: Attachment): AttachmentRecord {
    return {
      id: row.id,
      document_name: row.document_name,
      attachable_type: row.attachable_type,
      attachable_id: row.attachable_id,
      created_by: row.created_by ?? null,
      created_at: row.created_at,
    };
  }
}