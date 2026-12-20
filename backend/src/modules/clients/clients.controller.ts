import {
  Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, UploadedFiles, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  AuthUser, CurrentUser, JwtAuthGuard, MAX_FILES_PER_REQUEST, MAX_UPLOAD_BYTES, Roles, RolesGuard,
  type UploadedFileLike,
} from '../../common/index.js';
import { UserRole } from '../../utils/index.js';
import { ClientsService } from './clients.service.js';
import { CreateClientDto, SearchClientsQueryDto, UpdateClientDto } from './dto/index.js';

@Controller('clients')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  /**
   * POST /clients — any role. JSON, or multipart/form-data with `files` (+ `document_names`).
   *
   * Process: creates the client with its attachments, or restores a matching archived client
   * (see ClientsService.create). Responds 201 in both cases; `restored` tells them apart.
   *
   * @param user - Authenticated user.
   * @param dto - Client fields.
   * @param files - Optional files (max 10, 4MB each; pdf/jpeg/png/webp).
   * @returns `{ message, restored, matched_by, restored_attachments, client }`.
   * @throws BadRequestException - Validation failed / no national_id and passport / bad file.
   * @throws ConflictException - Active duplicate, or ID and passport match different clients.
   * @throws ServiceUnavailableException - Files sent but storage not configured.
   */
  @Post()
  @UseInterceptors(FilesInterceptor('files', MAX_FILES_PER_REQUEST, { limits: { fileSize: MAX_UPLOAD_BYTES } }))
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateClientDto,
    @UploadedFiles() files: UploadedFileLike[] = [],
  ) {
    return this.clientsService.create(dto, files, user);
  }

  /**
   * GET /clients?q&page&limit — any role. Active clients only.
   *
   * @param query - Search text and pagination.
   * @returns `{ items, pagination }`.
   * @throws BadRequestException - Invalid query.
   */
  @Get()
  search(@Query() query: SearchClientsQueryDto) {
    return this.clientsService.search(query);
  }

  /**
   * GET /clients/:id/poas — any role. POAs in which the client is a party.
   *
   * @param id - Client ID.
   * @returns Array of POAs.
   * @throws NotFoundException - Client not found or archived.
   */
  @Get(':id/poas')
  findPoas(@Param('id', ParseIntPipe) id: number) {
    return this.clientsService.findPoas(id);
  }

  /**
   * GET /clients/:id — any role. Client with attachments and POAs.
   *
   * @param id - Client ID.
   * @returns `{ client, attachments, poas }`.
   * @throws NotFoundException - Client not found or archived.
   */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.clientsService.findOne(id);
  }

  /**
   * PATCH /clients/:id — any role.
   *
   * @param id - Client ID.
   * @param dto - Any subset of the client fields.
   * @param user - Authenticated user.
   * @returns `{ message, client }`.
   * @throws NotFoundException - Client not found.
   * @throws BadRequestException - Would leave neither national_id nor passport.
   * @throws ConflictException - national_id/passport used by another client.
   */
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClientDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.clientsService.update(id, dto, user);
  }

  /**
   * DELETE /clients/:id — ADMIN only. Archives the client and its attachments.
   *
   * @param id - Client ID.
   * @param user - Authenticated admin.
   * @returns `{ message }`.
   * @throws ForbiddenException - Not ADMIN.
   * @throws NotFoundException - Client not found.
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  archive(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.clientsService.archive(id, user);
  }
}