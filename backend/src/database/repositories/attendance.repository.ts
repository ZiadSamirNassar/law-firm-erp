import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CreationAttributes } from 'sequelize';
import { Attendance } from '../models/attendance.model.js';
import { User } from '../models/user.model.js';

@Injectable()
export class AttendanceRepository {
  constructor(
    @InjectModel(Attendance)
    private readonly attendanceModel: typeof Attendance,
  ) {}

  /** Finds a record by its primary key. Returns null if not found. */
  async findById(id: number): Promise<Attendance | null> {
    return this.attendanceModel.findByPk(id);
  }

  /**
   * Finds the check-in record of a user for a specific day.
   * @param userId - ID of the staff member.
   * @param date - Day in 'YYYY-MM-DD' format.
   * @returns The attendance record, or null if the user has not checked in that day.
   */
  async findTodayByUserId(userId: number, date: string): Promise<Attendance | null> {
    return this.attendanceModel.findOne({
      where: { user_id: userId, date },
    });
  }

  /** Creates a new attendance record. */
  async create(data: CreationAttributes<Attendance>): Promise<Attendance> {
    return this.attendanceModel.create(data);
  }

  /**
   * Lists one user's check-ins, newest date first, with the total count.
   * @param userId - ID of the staff member.
   * @param limit - Page size.
   * @param offset - Number of records to skip.
   * @returns `{ rows, count }` where count is the total across all pages.
   */
  async findPageByUserId(
    userId: number,
    limit: number,
    offset: number,
  ): Promise<{ rows: Attendance[]; count: number }> {
    return this.attendanceModel.findAndCountAll({
      where: { user_id: userId },
      order: [
        ['date', 'DESC'],
        ['id', 'DESC'],
      ],
      limit,
      offset,
    });
  }

  /**
   * Lists every check-in of a day together with the owner's basic info (no password).
   * @param date - Day in 'YYYY-MM-DD' format.
   * @returns Records ordered by check-in time (earliest first).
   */
  async findAllByDateWithUser(date: string): Promise<Attendance[]> {
    return this.attendanceModel.findAll({
      where: { date },
      include: [{ model: User, attributes: ['id', 'name', 'user_name', 'role'] }],
      order: [
        ['check_in_time', 'ASC'],
        ['id', 'ASC'],
      ],
    });
  }
}