import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import {
  type AuthUser, CurrentUser, JwtAuthGuard, PaginationQueryDto, Roles, RolesGuard,
} from '../../../common/index.js';
import { ExpenseEntityType, UserRole } from '../../../utils/index.js';
import { CreateExpenseDto, UpdateExpenseDto } from '../../expenses/dto/index.js';
import { ExpensesService } from '../../expenses/expenses.service.js';

@Controller('cases/:caseId/expenses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CaseExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  /**
   * POST /cases/:caseId/expenses (any role).
   *
   * @param caseId - `number`, case ID.
   * @param dto - `CreateExpenseDto`, request body.
   * @param user - `AuthUser`, the caller.
   * @returns `{ message, expense }` (201).
   * @throws BadRequestException - Invalid body or ID.
   * @throws NotFoundException - Case not found.
   * @throws ConflictException - Case archived.
   */
  @Post()
  create(
    @Param('caseId', ParseIntPipe) caseId: number,
    @Body() dto: CreateExpenseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.expensesService.create(ExpenseEntityType.CASE, caseId, dto, user);
  }

  /**
   * GET /cases/:caseId/expenses?page&limit (any role).
   *
   * @param caseId - `number`, case ID.
   * @param query - `PaginationQueryDto`, pagination.
   * @returns `{ items, pagination }`.
   * @throws BadRequestException - Invalid query.
   * @throws NotFoundException - Case not found.
   * @throws ConflictException - Case archived.
   */
  @Get()
  findPage(@Param('caseId', ParseIntPipe) caseId: number, @Query() query: PaginationQueryDto) {
    return this.expensesService.findPage(ExpenseEntityType.CASE, caseId, query);
  }

  /**
   * GET /cases/:caseId/expenses/:id (any role).
   *
   * @param caseId - `number`, case ID.
   * @param id - `number`, expense ID.
   * @returns `Expense`.
   * @throws NotFoundException - Case or expense not found.
   * @throws ConflictException - Case archived.
   */
  @Get(':id')
  findOne(@Param('caseId', ParseIntPipe) caseId: number, @Param('id', ParseIntPipe) id: number) {
    return this.expensesService.findOne(ExpenseEntityType.CASE, caseId, id);
  }

  /**
   * PATCH /cases/:caseId/expenses/:id (any role).
   *
   * @param caseId - `number`, case ID.
   * @param id - `number`, expense ID.
   * @param dto - `UpdateExpenseDto`, request body.
   * @param user - `AuthUser`, the caller.
   * @returns `{ message, expense }`.
   * @throws BadRequestException - Invalid body or ID.
   * @throws NotFoundException - Case or expense not found.
   * @throws ConflictException - Case archived.
   */
  @Patch(':id')
  update(
    @Param('caseId', ParseIntPipe) caseId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateExpenseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.expensesService.update(ExpenseEntityType.CASE, caseId, id, dto, user);
  }

  /**
   * DELETE /cases/:caseId/expenses/:id (ADMIN). Soft delete with attachments.
   *
   * @param caseId - `number`, case ID.
   * @param id - `number`, expense ID.
   * @param user - `AuthUser`, the admin.
   * @returns `{ message }`.
   * @throws ForbiddenException - Not ADMIN.
   * @throws NotFoundException - Case or expense not found.
   * @throws ConflictException - Case archived.
   */
  @Delete(':id')
  @Roles(UserRole.ADMIN)
  archive(
    @Param('caseId', ParseIntPipe) caseId: number,
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.expensesService.archive(ExpenseEntityType.CASE, caseId, id, user);
  }
}
