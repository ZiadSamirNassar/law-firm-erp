import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthUser, CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '../../../common/index.js';
import { UserRole } from '../../../utils/index.js';
import { CasesService } from './cases.service.js';
import { CreateCaseDto, SearchCasesQueryDto, UpdateCaseDto } from './dto/index.js';

@Controller('cases')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CasesController {
  constructor(private readonly casesService: CasesService) {}

  /**
   * POST /cases (any role). Creates a case with its parties.
   *
   * @param user - Authenticated user.
   * @param dto - Case fields and parties.
   * @returns `{ message, case }` (201).
   * @throws BadRequestException - Invalid body or party rules.
   * @throws ConflictException - Duplicate case.
   */
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateCaseDto) {
    return this.casesService.create(dto, user);
  }

  /**
   * GET /cases (any role; `archived=true` ADMIN only). Search, filter and paginate.
   *
   * @param query - Filters and pagination.
   * @param user - Authenticated user.
   * @returns `{ items, pagination }`.
   * @throws BadRequestException - Invalid query.
   * @throws ForbiddenException - Non-admin asking for archived cases.
   */
  @Get()
  search(@Query() query: SearchCasesQueryDto, @CurrentUser() user: AuthUser) {
    return this.casesService.search(query, user);
  }

  /**
   * GET /cases/:id (any role).
   *
   * @param id - Case ID.
   * @returns The case with its parties.
   * @throws NotFoundException - Not found or archived.
   */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.casesService.findOne(id);
  }

  /**
   * PATCH /cases/:id (any role). Updates case fields.
   *
   * @param id - Case ID.
   * @param dto - Subset of case fields.
   * @param user - Authenticated user.
   * @returns `{ message, case }`.
   * @throws NotFoundException - Case not found.
   * @throws ConflictException - Duplicate identity.
   */
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCaseDto, @CurrentUser() user: AuthUser) {
    return this.casesService.update(id, dto, user);
  }

  /**
   * DELETE /cases/:id (ADMIN). Soft delete with cascade.
   *
   * @param id - Case ID.
   * @param user - Authenticated admin.
   * @returns `{ message }`.
   * @throws ForbiddenException - Not ADMIN.
   * @throws NotFoundException - Case not found.
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  archive(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.casesService.archive(id, user);
  }

  /**
   * POST /cases/:id/restore (ADMIN).
   *
   * @param id - Case ID.
   * @param user - Authenticated admin.
   * @returns `{ message, case }` (200).
   * @throws ForbiddenException - Not ADMIN.
   * @throws NotFoundException - Case not found.
   * @throws ConflictException - Case is not archived.
   */
  @Post(':id/restore')
  @HttpCode(200)
  @Roles(UserRole.ADMIN)
  restore(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.casesService.restore(id, user);
  }
}
