import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  AuthUser, CurrentUser, JwtAuthGuard, MAX_UPLOAD_BYTES, Roles, RolesGuard, type UploadedFileLike,
} from '../../common/index.js';
import { UserRole } from '../../utils/index.js';
import { AttachmentsService } from './attachments.service.js';
import { CreateAttachmentDto, ListAttachmentsQueryDto } from './dto/index.js';

@Controller('attachments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  /**
   * POST /attachments — any role. Multipart: `file` + `attachable_type` + `attachable_id` + `document_name?`.
   *
   * Process: validates the parent, uploads the file to storage, saves the row, cleans up the file on failure.
   *
   * @param user - Authenticated user.
   * @param dto - Body fields.
   * @param file - Uploaded file (max 4MB; pdf/jpeg/png/webp).
   * @returns `{ message, attachment }` (HTTP 201).
   * @throws BadRequestException - Missing/unsupported file or invalid body.
   * @throws NotFoundException - Parent not found.
   * @throws ServiceUnavailableException - Storage not configured.
   * @throws BadGatewayException - Storage failure.
   */
  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_BYTES } }))
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateAttachmentDto,
    @UploadedFile() file: UploadedFileLike | undefined,
  ) {
    return this.attachmentsService.create(dto, file, user);
  }

  /**
   * GET /attachments?attachable_type=CLIENT|POA&attachable_id= — any role.
   *
   * @param query - Parent type and ID.
   * @returns Array of attachment records (no URLs).
   * @throws BadRequestException - Invalid query.
   * @throws NotFoundException - Parent not found.
   */
  @Get()
  findByEntity(@Query() query: ListAttachmentsQueryDto) {
    return this.attachmentsService.findByEntity(query.attachable_type, query.attachable_id);
  }

  /**
   * GET /attachments/:id — any role. Returns the record with a 10-minute download URL.
   *
   * @param id - Attachment ID.
   * @returns `{ ...record, url }`.
   * @throws NotFoundException - Attachment not found.
   * @throws ServiceUnavailableException - Storage not configured.
   * @throws BadGatewayException - Storage failure.
   */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.attachmentsService.findOne(id);
  }

  /**
   * DELETE /attachments/:id — ADMIN only. Soft delete.
   *
   * @param id - Attachment ID.
   * @param user - Authenticated admin.
   * @returns `{ message }`.
   * @throws ForbiddenException - Not ADMIN.
   * @throws NotFoundException - Attachment not found.
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.attachmentsService.remove(id, user);
  }
}