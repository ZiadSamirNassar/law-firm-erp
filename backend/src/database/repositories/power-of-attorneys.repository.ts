import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { escapeLike } from '../../utils/index.js';
import { Client } from '../models/client.model.js';
import { PoaClient } from '../models/poa-client.model.js';
import { PowerOfAttorney } from '../models/power-of-attorney.model.js';

export interface PoaPartyData {
  client_id: number | null;
  guest_client_name: string | null;
}

@Injectable()
export class PowerOfAttorneysRepository {
  constructor(
    @InjectModel(PowerOfAttorney) private readonly poaModel: typeof PowerOfAttorney,
    @InjectModel(PoaClient) private readonly partyModel: typeof PoaClient,
  ) {}

  /** Parties with their client; archived clients are still returned (history stays intact). */
  private get withParties() {
    return [
      {
        model: PoaClient,
        include: [{ model: Client, paranoid: false, attributes: ['id', 'client_name', 'client_phone'] }],
      },
    ];
  }

  /** Finds an active POA with its parties. */
  async findById(id: number): Promise<PowerOfAttorney | null> {
    return this.poaModel.findByPk(id, { include: this.withParties });
  }

  /** Finds a POA by its unique triple; `includeArchived` also matches soft-deleted ones. */
  async findByUnique(
    power_letter: string,
    power_number: string,
    power_date: string,
    includeArchived = false,
  ): Promise<PowerOfAttorney | null> {
    return this.poaModel.findOne({
      where: { power_letter, power_number, power_date },
      paranoid: !includeArchived,
    });
  }

  /** Paginated active POAs (newest first); `q` matches power_number or power_letter. */
  async search(q: string | undefined, limit: number, offset: number) {
    const pattern = q ? `%${escapeLike(q)}%` : undefined;
    return this.poaModel.findAndCountAll({
      where: pattern
        ? { [Op.or]: [{ power_number: { [Op.like]: pattern } }, { power_letter: { [Op.like]: pattern } }] }
        : {},
      include: this.withParties,
      distinct: true,
      order: [['power_date', 'DESC'], ['id', 'DESC']],
      limit,
      offset,
    });
  }

  /** Active POAs that have the given registered client as a party (all parties included). */
  async findByClientId(clientId: number): Promise<PowerOfAttorney[]> {
    const links = await this.partyModel.findAll({ where: { client_id: clientId }, attributes: ['poa_id'] });
    if (links.length === 0) return [];
    return this.poaModel.findAll({
      where: { id: { [Op.in]: links.map((l) => l.poa_id) } },
      include: this.withParties,
      order: [['power_date', 'DESC'], ['id', 'DESC']],
    });
  }

  /** Creates a POA and all its parties atomically. Returns the new POA id. */
  async createWithParties(
    data: { power_number: string; power_letter: string; power_date: string; created_by: number },
    parties: PoaPartyData[],
  ): Promise<number> {
    return this.poaModel.sequelize!.transaction(async (transaction) => {
      const poa = await this.poaModel.create({ ...data, updated_by: data.created_by }, { transaction });
      await this.partyModel.bulkCreate(
        parties.map((p) => ({ ...p, poa_id: poa.id })),
        { transaction, validate: true },
      );
      return poa.id;
    });
  }

  /** Soft-deletes a POA. Returns false if not found. */
  async archive(id: number, userId: number): Promise<boolean> {
    const poa = await this.poaModel.findByPk(id);
    if (!poa) return false;
    await poa.update({ updated_by: userId });
    await poa.destroy();
    return true;
  }
}