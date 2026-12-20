import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CreationAttributes, Op } from 'sequelize';
import { AttachableType, escapeLike } from '../../utils/index.js';
import { Attachment } from '../models/attachment.model.js';
import { Client, ClientCreationAttributes } from '../models/client.model.js';

/** File already stored in the storage provider, waiting to be saved as an attachment row. */
export interface NewAttachmentData {
  document_name: string;
  file_path: string;
}

@Injectable()
export class ClientsRepository {
  constructor(
    @InjectModel(Client)
    private readonly clientModel: typeof Client,
    @InjectModel(Attachment)
    private readonly attachmentModel: typeof Attachment,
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

  /** Finds active clients by ids (archived ones are excluded). */
  async findByIds(ids: number[]): Promise<Client[]> {
    return this.clientModel.findAll({ where: { id: { [Op.in]: ids } } });
  }

  /** Paginated active clients; `q` matches client_name, national_id or passport (LIKE). */
  async search(q: string | undefined, limit: number, offset: number): Promise<{ rows: Client[]; count: number }> {
    const pattern = q ? `%${escapeLike(q)}%` : undefined;
    return this.clientModel.findAndCountAll({
      where: pattern
        ? { [Op.or]: ['client_name', 'national_id', 'passport'].map((f) => ({ [f]: { [Op.like]: pattern } })) }
        : {},
      order: [['client_name', 'ASC'], ['id', 'ASC']],
      limit,
      offset,
    });
  }

  /** Creates a client and its attachment rows atomically. */
  async createWithAttachments(
    data: CreationAttributes<Client>,
    attachments: NewAttachmentData[],
    userId: number,
  ): Promise<Client> {
    return this.clientModel.sequelize!.transaction(async (transaction) => {
      const client = await this.clientModel.create(data, { transaction });
      await this.attachmentModel.bulkCreate(
        attachments.map((a) => ({
          ...a,
          attachable_type: AttachableType.CLIENT,
          attachable_id: client.id,
          created_by: userId,
          updated_by: userId,
        })),
        { transaction },
      );
      return client;
    });
  }

  /**
   * Atomically restores an archived client, applies the changed fields, restores the attachments
   * archived together with the client (deleted_at >= the client's archive time; attachments removed
   * individually earlier stay deleted) and adds the new attachment rows.
   */
  async restoreArchived(
    client: Client,
    changes: Partial<ClientCreationAttributes>,
    attachments: NewAttachmentData[],
    userId: number,
  ): Promise<{ client: Client; restored_attachments: number }> {
    const archivedAt = client.deleted_at as Date;
    return this.clientModel.sequelize!.transaction(async (transaction) => {
      await client.restore({ transaction });
      await client.update({ ...changes, updated_by: userId }, { transaction });
      const [restored_attachments] = await this.attachmentModel.update(
        { deleted_at: null },
        {
          where: {
            attachable_type: AttachableType.CLIENT,
            attachable_id: client.id,
            deleted_at: { [Op.gte]: archivedAt },
          },
          paranoid: false,
          transaction,
        },
      );
      await this.attachmentModel.bulkCreate(
        attachments.map((a) => ({
          ...a,
          attachable_type: AttachableType.CLIENT,
          attachable_id: client.id,
          created_by: userId,
          updated_by: userId,
        })),
        { transaction },
      );
      return { client, restored_attachments };
    });
  }

  /** Updates fields of an active client. Returns null if it does not exist. */
  async updateById(id: number, data: Partial<ClientCreationAttributes>): Promise<Client | null> {
    const client = await this.clientModel.findByPk(id);
    return client ? client.update(data) : null;
  }

  /** Soft-deletes a client together with its attachments. Returns false if not found. */
  async archive(id: number, userId: number): Promise<boolean> {
    return this.clientModel.sequelize!.transaction(async (transaction) => {
      const client = await this.clientModel.findByPk(id, { transaction });
      if (!client) return false;
      const where = { attachable_type: AttachableType.CLIENT, attachable_id: id };
      await client.update({ updated_by: userId }, { transaction });
      await client.destroy({ transaction });
      await this.attachmentModel.update({ updated_by: userId }, { where, transaction });
      await this.attachmentModel.destroy({ where, transaction });
      return true;
    });
  }

}