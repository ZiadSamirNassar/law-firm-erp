import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Attendance } from '../models/attendance.model.js';
import { CreationAttributes } from 'sequelize';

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
}