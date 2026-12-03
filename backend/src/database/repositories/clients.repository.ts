import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CreationAttributes, Op } from 'sequelize';
import { Client } from '../models/client.model.js';

@Injectable()
export class ClientsRepository {
  constructor(
    @InjectModel(Client)
    private readonly clientModel: typeof Client,
  ) {}

  /** Finds an active (not archived) client by primary key. */
  async findById(id: number): Promise<Client | null> {
    return this.clientModel.findByPk(id);
  }

  /** Searches active clients by partial name match (LIKE %name%). */
  async searchByName(name: string): Promise<Client[]> {
    return this.clientModel.findAll({
      where: { client_name: { [Op.like]: `%${name}%` } },
      order: [['client_name', 'ASC']],
    });
  }

  /**
   * Finds a client by national ID.
   * @param includeArchived - When true, also searches soft-deleted clients
   *   (used by the "restore archived client" flow).
   */
  async findByNationalId(nationalId: string, includeArchived = false): Promise<Client | null> {
    return this.clientModel.findOne({
      where: { national_id: nationalId },
      paranoid: !includeArchived,
    });
  }

  /**
   * Finds a client by passport number.
   * @param includeArchived - When true, also searches soft-deleted clients.
   */
  async findByPassport(passport: string, includeArchived = false): Promise<Client | null> {
    return this.clientModel.findOne({
      where: { passport },
      paranoid: !includeArchived,
    });
  }

  /** Creates a new client. */
  async create(data: CreationAttributes<Client>): Promise<Client> {
    return this.clientModel.create(data);
  }

  /** Restores a soft-deleted client (clears deleted_at). */
  async restore(client: Client): Promise<Client> {
    await client.restore();
    return client;
  }
}