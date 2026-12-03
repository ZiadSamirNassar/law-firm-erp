import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CreationAttributes } from 'sequelize';
import { User } from '../models/user.model.js';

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

}