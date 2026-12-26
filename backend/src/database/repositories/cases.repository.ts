import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, Transaction, WhereOptions } from 'sequelize';
import { AttachableType, ExpenseEntityType } from '../../utils/enums.js';
import { escapeLike } from '../../utils/pagination.js';
import { Attachment } from '../models/attachment.model.js';
import { CaseClient, CaseClientCreationAttributes } from '../models/case-client.model.js';
import { CaseOpponent, CaseOpponentCreationAttributes } from '../models/case-opponent.model.js';
import { CaseSession } from '../models/case-session.model.js';
import { Case, CaseCreationAttributes } from '../models/case.model.js';
import { Client } from '../models/client.model.js';
import { Expense } from '../models/expense.model.js';
import { archiveTimestamp } from './soft-delete.js';

export type UpdatableCaseFields = Partial<
  Pick<Case, 'case_number' | 'case_date' | 'case_type' | 'court' | 'case_subject' | 'updated_by'>
>;

export interface CaseSearchFilters {
  q?: string;
  court?: string;
  case_type?: string;
  case_date?: string;
  client_id?: number;
  archived?: boolean;
}

type ClientPartyData = Pick<CaseClientCreationAttributes, 'client_id' | 'guest_client_name' | 'client_state'>;
type OpponentData = Pick<CaseOpponentCreationAttributes, 'opponent_name' | 'opponent_state'>;

export interface CurrentParties {
  clients: CaseClient[];
  opponents: CaseOpponent[];
}

export interface PartyChanges {
  addClients?: ClientPartyData[];
  updateClients?: { id: number; data: ClientPartyData }[];
  removeClientIds?: number[];
  addOpponents?: OpponentData[];
  updateOpponents?: { id: number; data: OpponentData }[];
  removeOpponentIds?: number[];
}

@Injectable()
export class CasesRepository {
  constructor(
    @InjectModel(Case) private readonly caseModel: typeof Case,
    @InjectModel(CaseClient) private readonly caseClientModel: typeof CaseClient,
    @InjectModel(CaseOpponent) private readonly opponentModel: typeof CaseOpponent,
    @InjectModel(CaseSession) private readonly sessionModel: typeof CaseSession,
    @InjectModel(Expense) private readonly expenseModel: typeof Expense,
    @InjectModel(Attachment) private readonly attachmentModel: typeof Attachment,
  ) {}

  /** Finds a case by ID; `includeArchived` also returns a soft-deleted one. */
  async findById(id: number, includeArchived = false): Promise<Case | null> {
    return this.caseModel.findByPk(id, { paranoid: !includeArchived });
  }

  /** Finds a case by its unique triple; `includeArchived` also matches soft-deleted ones. */
  async findByIdentity(
    case_number: string,
    case_date: string,
    court: string,
    includeArchived = false,
  ): Promise<Case | null> {
    return this.caseModel.findOne({
      where: { case_number, case_date, court },
      paranoid: !includeArchived,
    });
  }

  /**
   * Finds an active case with its active parties and sessions.
   * Expenses are polymorphic: read them through ExpensesRepository.findPageByEntity.
   * Archived clients are still returned, so the case history stays intact.
   */
  async findByIdWithDetails(id: number): Promise<Case | null> {
    return this.caseModel.findByPk(id, {
      include: [
        {
          model: CaseClient,
          separate: true,
          include: [{ model: Client, paranoid: false, attributes: ['id', 'client_name', 'client_phone'] }],
        },
        { model: CaseOpponent, separate: true },
        { model: CaseSession, separate: true, order: [['session_date', 'ASC'], ['session_time', 'ASC']] },
      ],
    });
  }

  /** Paginated cases (active, or archived only) with their parties, newest first. */
  async search(filters: CaseSearchFilters, limit: number, offset: number): Promise<{ rows: Case[]; count: number }> {
    const { q, court, case_type, case_date, client_id, archived = false } = filters;
    const conditions: WhereOptions[] = [];
    if (court) conditions.push({ court });
    if (case_type) conditions.push({ case_type });
    if (case_date) conditions.push({ case_date });
    if (archived) conditions.push({ deleted_at: { [Op.ne]: null } });
    // Party rows of an archived case are archived too.
    const paranoid = !archived;

    if (client_id) {
      const links = await this.caseClientModel.findAll({ where: { client_id }, attributes: ['case_id'], paranoid });
      conditions.push({ id: { [Op.in]: links.map((l) => l.case_id) } });
    }
    if (q) {
      const like = { [Op.like]: `%${escapeLike(q)}%` };
      const clientMatches = await this.caseClientModel.findAll({
        where: { [Op.or]: [{ guest_client_name: like }, { '$client.client_name$': like }] },
        include: [{ model: Client, paranoid: false, attributes: [] }],
        attributes: ['case_id'],
        paranoid,
      });
      const opponentMatches = await this.opponentModel.findAll({
        where: { opponent_name: like },
        attributes: ['case_id'],
        paranoid,
      });
      const ids = [...clientMatches, ...opponentMatches].map((m) => m.case_id);
      conditions.push({
        [Op.or]: [{ case_number: like }, { case_subject: like }, { court: like }, { id: { [Op.in]: ids } }],
      });
    }

    return this.caseModel.findAndCountAll({
      where: { [Op.and]: conditions },
      include: [
        {
          model: CaseClient,
          separate: true,
          paranoid,
          include: [{ model: Client, paranoid: false, attributes: ['id', 'client_name', 'client_phone'] }],
        },
        { model: CaseOpponent, separate: true, paranoid },
      ],
      order: [['created_at', 'DESC'], ['id', 'DESC']],
      paranoid,
      limit,
      offset,
    });
  }

  /**
   * Creates a case with its initial clients and opponents atomically.
   * The "at least one client" rule is enforced by the service.
   * @returns The new case ID.
   * @throws UniqueConstraintError if the identity triple exists (active or archived).
   */
  async createWithParties(
    data: CaseCreationAttributes,
    clients: Omit<CaseClientCreationAttributes, 'case_id'>[],
    opponents: Omit<CaseOpponentCreationAttributes, 'case_id'>[] = [],
  ): Promise<number> {
    return this.caseModel.sequelize!.transaction(async (transaction) => {
      const created = await this.caseModel.create(data, { transaction });
      const audit = { case_id: created.id, created_by: data.created_by, updated_by: data.created_by };
      await this.caseClientModel.bulkCreate(
        clients.map((c) => ({ ...c, ...audit })),
        { transaction, validate: true },
      );
      await this.opponentModel.bulkCreate(
        opponents.map((o) => ({ ...o, ...audit })),
        { transaction, validate: true },
      );
      return created.id;
    });
  }

  /**
   * Locks an active case, lets `plan` decide the changes from its current parties, and applies them atomically.
   * @returns false if there is no active case with this ID.
   */
  async changeParties(
    caseId: number,
    userId: number,
    plan: (current: CurrentParties) => PartyChanges,
  ): Promise<boolean> {
    return this.caseModel.sequelize!.transaction(async (transaction) => {
      const found = await this.caseModel.findByPk(caseId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!found) return false;

      const where = { case_id: caseId };
      const clients = await this.caseClientModel.findAll({ where, transaction });
      const opponents = await this.opponentModel.findAll({ where, transaction });
      const changes = plan({ clients, opponents });

      const audit = { case_id: caseId, created_by: userId, updated_by: userId };
      const removed = { deleted_at: archiveTimestamp(), deleted_by: userId, updated_by: userId };
      // Removals first; validate: false so the XOR validator does not run on partial values.
      if (changes.removeClientIds?.length) {
        await this.caseClientModel.update(removed, {
          where: { ...where, id: changes.removeClientIds },
          transaction,
          validate: false,
        });
      }
      if (changes.removeOpponentIds?.length) {
        await this.opponentModel.update(removed, {
          where: { ...where, id: changes.removeOpponentIds },
          transaction,
          validate: false,
        });
      }
      for (const { id, data } of changes.updateClients ?? []) {
        const row = clients.find((c) => c.id === id)!;
        row.set(data);
        if (row.changed()) await row.set({ updated_by: userId }).save({ transaction });
      }
      for (const { id, data } of changes.updateOpponents ?? []) {
        const row = opponents.find((o) => o.id === id)!;
        row.set(data);
        if (row.changed()) await row.set({ updated_by: userId }).save({ transaction });
      }
      await this.caseClientModel.bulkCreate(
        (changes.addClients ?? []).map((c) => ({ ...c, ...audit })),
        { transaction, validate: true },
      );
      await this.opponentModel.bulkCreate(
        (changes.addOpponents ?? []).map((o) => ({ ...o, ...audit })),
        { transaction, validate: true },
      );
      await this.caseModel.update({ updated_by: userId }, { where: { id: caseId }, transaction, validate: false });
      return true;
    });
  }

  /** Updates an active case. Returns null if it does not exist. */
  async updateById(id: number, data: UpdatableCaseFields): Promise<Case | null> {
    const found = await this.caseModel.findByPk(id);
    return found ? found.update(data) : null;
  }

  /**
   * Soft-deletes a case, its parties, sessions, expenses and their attachments in one transaction.
   * All rows get the same deleted_at / deleted_by, which is what `restore` matches on.
   * @returns false if there is no active case with this ID.
   */
  async archive(id: number, userId: number): Promise<boolean> {
    return this.caseModel.sequelize!.transaction(async (transaction) => {
      const found = await this.caseModel.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
      if (!found) return false;

      const deleted_at = archiveTimestamp();
      const values = { deleted_at, deleted_by: userId, updated_by: userId };
      const attachmentsWhere = await this.attachmentsOf(id, transaction);
      // validate: false — a bulk update would run the case_clients XOR validator on partial values.
      const options = { where: { case_id: id }, transaction, validate: false };

      await this.caseClientModel.update(values, options);
      await this.opponentModel.update(values, options);
      await this.sessionModel.update(values, options);
      await this.expenseModel.update(values, { ...options, where: this.expensesOf(id) });
      await this.attachmentModel.update(
        { deleted_at, updated_by: userId },
        { where: attachmentsWhere, transaction },
      );
      // Static update: instance.update() silently ignores deleted_at.
      await this.caseModel.update(values, { where: { id }, transaction, validate: false });
      return true;
    });
  }

  /**
   * Restores an archived case with exactly the records archived together with it.
   * Records that were archived individually before stay archived.
   * @returns false if there is no archived case with this ID.
   */
  async restore(id: number, userId: number): Promise<boolean> {
    return this.caseModel.sequelize!.transaction(async (transaction) => {
      const found = await this.caseModel.findByPk(id, {
        paranoid: false,
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!found?.deleted_at) return false;

      const { deleted_at, deleted_by } = found;
      const values = { deleted_at: null, deleted_by: null, updated_by: userId };
      const options = {
        where: { case_id: id, deleted_at, deleted_by },
        paranoid: false,
        transaction,
        validate: false,
      };

      await this.caseClientModel.update(values, options);
      await this.opponentModel.update(values, options);
      await this.sessionModel.update(values, options);
      await this.expenseModel.update(values, {
        ...options,
        where: { ...this.expensesOf(id), deleted_at, deleted_by },
      });
      await this.attachmentModel.update(
        { deleted_at: null, updated_by: userId },
        {
          where: { [Op.and]: [await this.attachmentsOf(id, transaction), { deleted_at }] },
          paranoid: false,
          transaction,
        },
      );
      await this.caseModel.update(values, { where: { id }, paranoid: false, transaction, validate: false });
      return true;
    });
  }

  /** Condition matching the expenses of a case. */
  private expensesOf(caseId: number) {
    return { entity_type: ExpenseEntityType.CASE, entity_id: caseId };
  }

  /** Condition matching the attachments of a case and of all its expenses (archived ones included). */
  private async attachmentsOf(caseId: number, transaction: Transaction): Promise<WhereOptions> {
    const expenses = await this.expenseModel.findAll({
      where: this.expensesOf(caseId),
      attributes: ['id'],
      paranoid: false,
      transaction,
    });
    return {
      [Op.or]: [
        { attachable_type: AttachableType.CASE, attachable_id: caseId },
        { attachable_type: AttachableType.EXPENSE, attachable_id: { [Op.in]: expenses.map((e) => e.id) } },
      ],
    };
  }
}
