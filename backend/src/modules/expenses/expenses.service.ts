import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser, PaginatedResult, PaginationQueryDto } from '../../common/index.js';
import { CasesRepository, Expense, ExpensesRepository } from '../../database/index.js';
import { buildPagination, ExpenseEntityType } from '../../utils/index.js';
import type { CreateExpenseDto, UpdateExpenseDto } from './dto/index.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 15;

/** Cross-domain expenses. Each parent type only needs a branch in assertActiveParent. */
@Injectable()
export class ExpensesService {
  constructor(
    private readonly expensesRepository: ExpensesRepository,
    private readonly casesRepository: CasesRepository,
  ) {}

  /**
   * Records an expense for an active parent (created_by / updated_by = caller).
   *
   * @param type - `ExpenseEntityType`, parent type.
   * @param entityId - `number`, parent ID.
   * @param dto - `CreateExpenseDto`, expense fields.
   * @param user - `AuthUser`, the caller.
   * @returns `Promise<{ message: string; expense: Expense }>`.
   * @throws BadRequestException - Parent type not supported yet.
   * @throws NotFoundException - Parent not found.
   * @throws ConflictException - Parent archived.
   */
  async create(type: ExpenseEntityType, entityId: number, dto: CreateExpenseDto, user: AuthUser) {
    await this.assertActiveParent(type, entityId);
    const expense = await this.expensesRepository.create({
      ...dto,
      entity_type: type,
      entity_id: entityId,
      created_by: user.id,
      updated_by: user.id,
    });
    return { message: 'Expense created successfully', expense };
  }

  /**
   * Lists the active expenses of a parent, newest expense_date first.
   *
   * @param type - `ExpenseEntityType`, parent type.
   * @param entityId - `number`, parent ID.
   * @param query - `PaginationQueryDto`, `page` (default 1) and `limit` (default 15).
   * @returns `Promise<PaginatedResult<Expense>>`.
   * @throws BadRequestException - Parent type not supported yet.
   * @throws NotFoundException - Parent not found.
   * @throws ConflictException - Parent archived.
   */
  async findPage(
    type: ExpenseEntityType,
    entityId: number,
    query: PaginationQueryDto,
  ): Promise<PaginatedResult<Expense>> {
    await this.assertActiveParent(type, entityId);
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const { rows, count } = await this.expensesRepository.findPageByEntity(type, entityId, limit, (page - 1) * limit);
    return { items: rows, pagination: buildPagination(page, limit, count) };
  }

  /**
   * Returns one active expense of a parent.
   *
   * @param type - `ExpenseEntityType`, parent type.
   * @param entityId - `number`, parent ID.
   * @param id - `number`, expense ID.
   * @returns `Promise<Expense>`.
   * @throws BadRequestException - Parent type not supported yet.
   * @throws NotFoundException - Parent or expense not found under it.
   * @throws ConflictException - Parent archived.
   */
  async findOne(type: ExpenseEntityType, entityId: number, id: number): Promise<Expense> {
    await this.assertActiveParent(type, entityId);
    const expense = await this.expensesRepository.findById(id);
    if (!expense || expense.entity_type !== type || expense.entity_id !== entityId) {
      throw new NotFoundException(`Expense #${id} not found`);
    }
    return expense;
  }

  /**
   * Updates an expense (never its parent) and records updated_by.
   *
   * @param type - `ExpenseEntityType`, parent type.
   * @param entityId - `number`, parent ID.
   * @param id - `number`, expense ID.
   * @param dto - `UpdateExpenseDto`, any subset of fields.
   * @param user - `AuthUser`, the caller.
   * @returns `Promise<{ message: string; expense: Expense }>`.
   * @throws BadRequestException - Parent type not supported yet.
   * @throws NotFoundException - Parent or expense not found.
   * @throws ConflictException - Parent archived.
   */
  async update(type: ExpenseEntityType, entityId: number, id: number, dto: UpdateExpenseDto, user: AuthUser) {
    await this.findOne(type, entityId, id);
    // Omitted DTO fields exist as `undefined` (class fields); they must not reach the model.
    const changes = Object.fromEntries(Object.entries(dto).filter(([, v]) => v !== undefined));
    const expense = await this.expensesRepository.updateById(id, { ...changes, updated_by: user.id });
    if (!expense) throw new NotFoundException(`Expense #${id} not found`);
    return { message: 'Expense updated successfully', expense };
  }

  /**
   * Soft-deletes an expense and its attachments in one transaction (repository).
   *
   * @param type - `ExpenseEntityType`, parent type.
   * @param entityId - `number`, parent ID.
   * @param id - `number`, expense ID.
   * @param user - `AuthUser`, stored as deleted_by.
   * @returns `Promise<{ message: string }>`.
   * @throws BadRequestException - Parent type not supported yet.
   * @throws NotFoundException - Parent or expense not found.
   * @throws ConflictException - Parent archived.
   */
  async archive(type: ExpenseEntityType, entityId: number, id: number, user: AuthUser) {
    await this.findOne(type, entityId, id);
    if (!(await this.expensesRepository.archive(id, user.id))) {
      throw new NotFoundException(`Expense #${id} not found`);
    }
    return { message: 'Expense archived successfully' };
  }

  /**
   * Polymorphic parent check (there is no database foreign key).
   *
   * @param type - `ExpenseEntityType`, parent type.
   * @param entityId - `number`, parent ID.
   * @returns `Promise<void>`.
   * @throws BadRequestException - COMPANY is not supported until Phase 2.
   * @throws NotFoundException - Parent not found.
   * @throws ConflictException - Parent archived.
   */
  private async assertActiveParent(type: ExpenseEntityType, entityId: number): Promise<void> {
    if (type !== ExpenseEntityType.CASE) {
      throw new BadRequestException(`Expenses for ${type} are not supported yet`);
    }
    const found = await this.casesRepository.findById(entityId, true);
    if (!found) throw new NotFoundException(`Case #${entityId} not found`);
    if (found.deleted_at) throw new ConflictException(`Case #${entityId} is archived`);
  }
}
