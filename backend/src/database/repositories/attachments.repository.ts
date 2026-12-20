import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Attachment } from '../models/attachment.model.js';
import { AttachableType } from '../../utils/enums.js';
import { CreationAttributes } from 'sequelize';

@Injectable()
export class AttachmentsRepository {
  constructor(
    @InjectModel(Attachment)
    private readonly attachmentModel: typeof Attachment,
  ) {}

  /** Finds an attachment by primary key. */
  async findById(id: number): Promise<Attachment | null> {
    return this.attachmentModel.findByPk(id);
  }

  /**
   * Finds all attachments of a parent record (case, fee, or POA).
   * @param type - 'CASE' | 'FEE' | 'POA'.
   * @param id - ID of the parent record.
   */
  async findByEntity(type: AttachableType | string, id: number): Promise<Attachment[]> {
    return this.attachmentModel.findAll({
      where: { attachable_type: type, attachable_id: id },
      order: [['created_at', 'DESC']],
    });
  }

  /** Creates a new attachment record. */
  async create(data: CreationAttributes<Attachment>): Promise<Attachment> {
    return this.attachmentModel.create(data);
  }

  /** Deletes all attachments of a parent record. Returns the number of deleted rows. */
  async deleteByEntity(type: AttachableType, id: number): Promise<number> {
    return this.attachmentModel.destroy({
      where: { attachable_type: type, attachable_id: id },
    });
  }

  /** Soft-deletes one attachment and records who did it. The physical file is kept. */
  async markDeleted(attachment: Attachment, userId: number): Promise<void> {
    await attachment.update({ updated_by: userId });
    await attachment.destroy();
  }
}