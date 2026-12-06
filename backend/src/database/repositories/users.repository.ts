import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CreationAttributes } from 'sequelize';
import { User } from '../models/user.model.js';
import { UserRole } from '../../utils/index.js';
import { Op } from 'sequelize';

/** Fields of a user that may be changed after creation. */
export type UpdatableUserFields = Partial<
    Pick<User, 'name' | 'role' | 'is_active' | 'password' | 'telegram_chat_id'>
>;

@Injectable()
export class UsersRepository {
    constructor(
        @InjectModel(User)
        private readonly userModel: typeof User,
    ) { }

    /** Creates a new user record. */
    async create(data: CreationAttributes<User>): Promise<User> {
        return this.userModel.create(data);
    }

    /** Finds a user by their ID. */
    async findById(id: number): Promise<User | null> {
        return this.userModel.findByPk(id);
    }

    /** Finds a user by their username. 
     * @param user_name - The username to search for.
     * @returns The user record, or null if not found.
    */
    async findByUserName(user_name: string): Promise<User | null> {
        return this.userModel.findOne({ where: { user_name } });
    }

    /** Finds a user by their Telegram chat ID. 
     * @param telegram_chat_id - The Telegram chat ID to search for.
     * @returns The user record, or null if not found.
    */
    async findByTelegramChatId(telegram_chat_id: string): Promise<User | null> {
        return this.userModel.findOne({ where: { telegram_chat_id } });
    }

    /** Counts all users in the table (used by the default-admin seeder). */
    async count(): Promise<number> {
        return this.userModel.count();
    }

    /**
     * Lists all users ordered by ID, WITHOUT the password column.
     * @returns Every user record with the password attribute excluded.
     */
    async findAll(): Promise<User[]> {
        return this.userModel.findAll({
            attributes: { exclude: ['password'] },
            order: [['id', 'ASC']],
        });
    }


    /**
     * Lists active ADMIN users that have a linked Telegram chat (used for admin alerts).
     * @returns Admin user records (password excluded) with a non-null telegram_chat_id.
     */
    async findActiveAdminsWithTelegram(): Promise<User[]> {
        return this.userModel.findAll({
            where: {
                role: UserRole.ADMIN,
                is_active: true,
                telegram_chat_id: { [Op.ne]: null },
            },
            attributes: { exclude: ['password'] },
        });
    }

    /**
     * Updates the given fields of a user.
     * @param id - ID of the user to update.
     * @param data - Fields to change.
     * @returns The updated user record, or null if no user has that ID.
     */
    async updateById(id: number, data: UpdatableUserFields): Promise<User | null> {
        const user = await this.userModel.findByPk(id);
        if (!user) {
            return null;
        }
        return user.update(data);
    }

}