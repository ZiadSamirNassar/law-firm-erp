import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { type AuthUser, CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '../../../common/index.js';
import { UserRole } from '../../../utils/index.js';
import { CaseSessionsService } from './case-sessions.service.js';
import { CreateCaseSessionDto, UpdateCaseSessionDto } from './dto/index.js';

@Controller('cases/:caseId/sessions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CaseSessionsController {
  constructor(private readonly sessionsService: CaseSessionsService) {}

  /**
   * POST /cases/:caseId/sessions (any role).
   *
   * @param caseId - `number`, parent case ID.
   * @param dto - `CreateCaseSessionDto`, request body.
   * @param user - `AuthUser`, the caller.
   * @returns `{ message, session }` (201).
   * @throws BadRequestException - Invalid body or ID.
   * @throws NotFoundException - Case not found.
   * @throws ConflictException - Case archived or slot used.
   */
  @Post()
  create(
    @Param('caseId', ParseIntPipe) caseId: number,
    @Body() dto: CreateCaseSessionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.sessionsService.create(caseId, dto, user);
  }

  /**
   * GET /cases/:caseId/sessions (any role).
   *
   * @param caseId - `number`, parent case ID.
   * @returns `CaseSession[]`, oldest first.
   * @throws NotFoundException - Case not found.
   * @throws ConflictException - Case archived.
   */
  @Get()
  findAll(@Param('caseId', ParseIntPipe) caseId: number) {
    return this.sessionsService.findAll(caseId);
  }

  /**
   * GET /cases/:caseId/sessions/:id (any role).
   *
   * @param caseId - `number`, parent case ID.
   * @param id - `number`, session ID.
   * @returns `CaseSession`.
   * @throws NotFoundException - Case or session not found.
   * @throws ConflictException - Case archived.
   */
  @Get(':id')
  findOne(@Param('caseId', ParseIntPipe) caseId: number, @Param('id', ParseIntPipe) id: number) {
    return this.sessionsService.findOne(caseId, id);
  }

  /**
   * PATCH /cases/:caseId/sessions/:id (any role).
   *
   * @param caseId - `number`, parent case ID.
   * @param id - `number`, session ID.
   * @param dto - `UpdateCaseSessionDto`, request body.
   * @param user - `AuthUser`, the caller.
   * @returns `{ message, session }`.
   * @throws BadRequestException - Invalid body or ID.
   * @throws NotFoundException - Case or session not found.
   * @throws ConflictException - Case archived or slot used.
   */
  @Patch(':id')
  update(
    @Param('caseId', ParseIntPipe) caseId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCaseSessionDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.sessionsService.update(caseId, id, dto, user);
  }

  /**
   * DELETE /cases/:caseId/sessions/:id (ADMIN). Soft delete.
   *
   * @param caseId - `number`, parent case ID.
   * @param id - `number`, session ID.
   * @param user - `AuthUser`, the admin.
   * @returns `{ message }`.
   * @throws ForbiddenException - Not ADMIN.
   * @throws NotFoundException - Case or session not found.
   * @throws ConflictException - Case archived.
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  archive(
    @Param('caseId', ParseIntPipe) caseId: number,
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.sessionsService.archive(caseId, id, user);
  }

  /**
   * PATCH /cases/:caseId/sessions/:id/restore (ADMIN).
   *
   * @param caseId - `number`, parent case ID.
   * @param id - `number`, session ID.
   * @param user - `AuthUser`, the admin.
   * @returns `{ message, session }`.
   * @throws ForbiddenException - Not ADMIN.
   * @throws NotFoundException - Case or session not found.
   * @throws ConflictException - Case archived or session not archived.
   */
  @Patch(':id/restore')
  @Roles(UserRole.ADMIN)
  restore(
    @Param('caseId', ParseIntPipe) caseId: number,
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.sessionsService.restore(caseId, id, user);
  }
}
