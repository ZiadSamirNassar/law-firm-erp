import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CreationAttributes } from 'sequelize';
import { AttendanceStatus } from '../../utils/enums.js';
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
   * Finds the record (PRESENT or ABSENT) of a user for a specific day.
   * @param userId - ID of the staff member.
   * @param date - Day in 'YYYY-MM-DD' format.
   * @returns The attendance record, or null if the user has no record that day.
   */
  async findTodayByUserId(userId: number, date: string): Promise<Attendance | null> {
    return this.attendanceModel.findOne({
      where: { user_id: userId, date },
    });
  }

  /** Creates a new attendance record (check-in or absence). */
  async create(data: CreationAttributes<Attendance>): Promise<Attendance> {
    return this.attendanceModel.create(data);
  }

  /**
   * Atomically stores the check-out time, only if the record is PRESENT and not yet checked out.
   * The condition lives in the WHERE clause, so two simultaneous requests cannot both succeed.
   * @param id - ID of the attendance record.
   * @param checkOutTime - Server time in 'HH:mm:ss'.
   * @returns true if THIS call stored the check-out, false otherwise.
   */
  async markCheckOut(id: number, checkOutTime: string): Promise<boolean> {
    const [affected] = await this.attendanceModel.update(
      { check_out_time: checkOutTime },
      { where: { id, status: AttendanceStatus.PRESENT, check_out_time: null } },
    );
    return affected === 1;
  }

  /**
   * Lists one user's records, newest date first, with the total count.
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
   * Lists every record of a day together with the owner's basic info (no password).
   * @param date - Day in 'YYYY-MM-DD' format.
   * @returns PRESENT records first (by check-in time), then ABSENT records.
   */
  async findAllByDateWithUser(date: string): Promise<Attendance[]> {
    return this.attendanceModel.findAll({
      where: { date },
      include: [{ model: User, attributes: ['id', 'name', 'user_name', 'role'] }],
      // MySQL sorts ENUM by definition order: PRESENT before ABSENT
      order: [
        ['status', 'ASC'],
        ['check_in_time', 'ASC'],
        ['id', 'ASC'],
      ],
    });
  }
}