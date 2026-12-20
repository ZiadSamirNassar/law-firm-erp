import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { AuthUser, CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '../../common/index.js';
import { UserRole } from '../../utils/index.js';
import { CreatePoaDto, SearchPoasQueryDto } from './dto/index.js';
import { PowerOfAttorneysService } from './power-of-attorneys.service.js';

@Controller('poas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PowerOfAttorneysController {
  constructor(private readonly poaService: PowerOfAttorneysService) {}

  /**
   * POST /poas — any role. Creates a POA with ≥ 1 party (registered client XOR guest name each).
   *
   * @param user - Authenticated user.
   * @param dto - `{ power_number, power_letter, power_date, parties[] }`.
   * @returns `{ message, poa }` (HTTP 201).
   * @throws BadRequestException - Invalid parties or unknown client.
   * @throws ConflictException - Duplicate (letter, number, date).
   */
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreatePoaDto) {
    return this.poaService.create(dto, user);
  }

  /**
   * GET /poas?q&page&limit — any role.
   *
   * @param query - Search and pagination.
   * @returns `{ items, pagination }`.
   * @throws BadRequestException - Invalid query.
   */
  @Get()
  search(@Query() query: SearchPoasQueryDto) {
    return this.poaService.search(query);
  }

  /**
   * GET /poas/:id — any role.
   *
   * @param id - POA ID.
   * @returns The POA with its parties.
   * @throws NotFoundException - POA not found or archived.
   */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.poaService.findOne(id);
  }

  /**
   * DELETE /poas/:id — ADMIN only. Soft delete.
   *
   * @param id - POA ID.
   * @param user - Authenticated admin.
   * @returns `{ message }`.
   * @throws ForbiddenException - Not ADMIN.
   * @throws NotFoundException - POA not found.
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  archive(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.poaService.archive(id, user);
  }
}