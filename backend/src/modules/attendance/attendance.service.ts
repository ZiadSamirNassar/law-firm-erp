import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UniqueConstraintError } from 'sequelize';
import type {
  AdminAttendanceRecord,
  AttendanceRecord,
  AttendanceUserInfo,
  AuthUser,
  PaginatedResult,
  PaginationMeta,
} from '../../common/index.js';
import { Attendance, AttendanceRepository, UsersRepository } from '../../database/index.js';
import { formatTime12hArabic, getServerDateTime, resolveTimeZone, UserRole } from '../../utils/index.js';
import { TelegramNotificationService } from '../telegram/telegram-notification.service.js';
import type { AttendanceHistoryQueryDto, CheckInDto } from './dto/index.js';

const ALREADY_CHECKED_IN = 'لقد قمت بتسجيل الحضور اليوم بالفعل';
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 15;

const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'مدير النظام',
  [UserRole.LAWYER]: 'محامي',
  [UserRole.SECRETARY]: 'سكرتارية',
};

/** Daily GPS check-in logic (check-in only, no check-out in this phase). */
@Injectable()
export class AttendanceService {
  private readonly logger = new Logger(AttendanceService.name);
  private readonly timeZone: string;

  constructor(
    config: ConfigService,
    private readonly attendanceRepository: AttendanceRepository,
    private readonly usersRepository: UsersRepository,
    private readonly notifier: TelegramNotificationService,
  ) {
    this.timeZone = resolveTimeZone(config.get<string>('APP_TIMEZONE'));
  }

  /**
   * Records today's check-in for the logged-in employee and alerts the admins on Telegram.
   *
   * Process:
   *  1. Reads the date/time from the SERVER clock in the configured timezone (client values are never used).
   *  2. Rejects if the user already checked in on that date.
   *  3. Rounds the coordinates to 8 decimals (column precision) and inserts the record; a race between two
   *     simultaneous requests is caught through the (user_id, date) unique index.
   *  4. Sends the Telegram alert (fail-safe: it can never fail the check-in).
   *
   * @param user - Authenticated user (`id`, `name`, `role` are used).
   * @param dto - `{ latitude, longitude }` already validated.
   * @returns `{ message: string; attendance: AttendanceRecord }`.
   * @throws ConflictException - If the user already checked in on the current server date.
   */
  async checkIn(
    user: AuthUser,
    dto: CheckInDto,
  ): Promise<{ message: string; attendance: AttendanceRecord }> {
    const { date, time } = getServerDateTime(this.timeZone);

    if (await this.attendanceRepository.findTodayByUserId(user.id, date)) {
      throw new ConflictException(ALREADY_CHECKED_IN);
    }

    let saved: Attendance;
    try {
      saved = await this.attendanceRepository.create({
        user_id: user.id,
        date,
        check_in_time: time,
        latitude: Number(dto.latitude.toFixed(8)),
        longitude: Number(dto.longitude.toFixed(8)),
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ConflictException(ALREADY_CHECKED_IN);
      }
      throw error;
    }

    const attendance = this.toRecord(saved);
    await this.sendCheckInNotifications(user, attendance);

    return { message: 'تم تسجيل الحضور بنجاح', attendance };
  }

  /**
   * Returns the logged-in employee's status for today plus their paginated history.
   *
   * Process: computes today's server date, loads today's record (if any), then loads the requested
   * page of records ordered by newest date first.
   *
   * @param userId - ID of the authenticated user.
   * @param query - `{ page?, limit? }` (defaults 1 and 15).
   * @returns `{ today: { date, checked_in, record }, items: AttendanceRecord[], pagination: PaginationMeta }`.
   * @throws Nothing.
   */
  async getMyAttendance(
    userId: number,
    query: AttendanceHistoryQueryDto,
  ): Promise<
    {
      today: { date: string; checked_in: boolean; record: AttendanceRecord | null };
    } & PaginatedResult<AttendanceRecord>
  > {
    const { date } = getServerDateTime(this.timeZone);
    const todayRecord = await this.attendanceRepository.findTodayByUserId(userId, date);
    const history = await this.getHistoryPage(userId, query);

    return {
      today: {
        date,
        checked_in: !!todayRecord,
        record: todayRecord ? this.toRecord(todayRecord) : null,
      },
      ...history,
    };
  }

  /**
   * ADMIN: lists every check-in of one day with the employee details.
   *
   * Process: uses the given date or today's server date, then loads all records with their users.
   *
   * @param date - Optional `YYYY-MM-DD` (already validated); defaults to today's server date.
   * @returns `{ date: string; total: number; items: AdminAttendanceRecord[] }` ordered by check-in time.
   * @throws Nothing.
   */
  async getDailyAttendance(
    date?: string,
  ): Promise<{ date: string; total: number; items: AdminAttendanceRecord[] }> {
    const day = date ?? getServerDateTime(this.timeZone).date;
    const rows = await this.attendanceRepository.findAllByDateWithUser(day);

    const items = rows.map((row) => ({
      ...this.toRecord(row),
      user: this.toUserInfo(row.user as AttendanceUserInfo),
    }));

    return { date: day, total: items.length, items };
  }

  /**
   * ADMIN: returns one employee's paginated check-in history with their basic info.
   *
   * Process: verifies the user exists, then loads the requested page ordered by newest date first.
   *
   * @param userId - ID of the employee whose history is requested.
   * @param query - `{ page?, limit? }` (defaults 1 and 15).
   * @returns `{ user: AttendanceUserInfo, items: AttendanceRecord[], pagination: PaginationMeta }`.
   * @throws NotFoundException - If no user has that ID.
   */
  async getUserAttendance(
    userId: number,
    query: AttendanceHistoryQueryDto,
  ): Promise<{ user: AttendanceUserInfo } & PaginatedResult<AttendanceRecord>> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const history = await this.getHistoryPage(userId, query);
    return { user: this.toUserInfo(user), ...history };
  }

  /**
   * Loads one page of a user's history.
   *
   * Process: normalizes page/limit, queries with offset, builds the pagination block.
   *
   * @param userId - Owner of the records.
   * @param query - Pagination query (missing values fall back to page 1 / limit 15).
   * @returns `{ items, pagination }`.
   * @throws Nothing.
   */
  private async getHistoryPage(
    userId: number,
    query: AttendanceHistoryQueryDto,
  ): Promise<PaginatedResult<AttendanceRecord>> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;
    const { rows, count } = await this.attendanceRepository.findPageByUserId(
      userId,
      limit,
      (page - 1) * limit,
    );

    return {
      items: rows.map((row) => this.toRecord(row)),
      pagination: this.buildPagination(page, limit, count),
    };
  }
  
  /**
   * Sends the check-in Telegram message to every active admin AND to the employee who checked in. Never throws.
   *
   * Process: builds ONE plain-text Arabic message (no parse_mode, so names cannot break formatting) and sends it
   * in parallel to the admins (those with a linked Telegram) and to the employee (only if their own Telegram is
   * linked and the account is active). It is awaited on purpose: serverless platforms (Vercel) may freeze the
   * function right after the response, which would drop a fire-and-forget request.
   *
   * @param user - The employee who checked in (also the recipient of the confirmation).
   * @param record - The saved check-in.
   * @returns Resolves when delivery finished or failed (failures are only logged).
   * @throws Nothing: any error is caught and logged as a warning.
   */
  private async sendCheckInNotifications(user: AuthUser, record: AttendanceRecord): Promise<void> {
    try {
      const message = this.buildTelegramMessage(user, record);
      const [adminsDelivered, employeeDelivered] = await Promise.all([
        this.notifier.sendToAdmins(message),
        this.notifier.sendToUser(user.id, message),
      ]);

      if (adminsDelivered === 0) {
        this.logger.warn(`Check-in alert for user ${user.id} was not delivered to any admin`);
      }
      if (!employeeDelivered) {
        this.logger.warn(`Check-in confirmation was not delivered to user ${user.id} (Telegram not linked or failed)`);
      }
    } catch (error) {
      this.logger.warn(`Check-in notifications failed: ${(error as Error).message}`);
    }
  }

  /**
   * Builds the Telegram message text.
   *
   * Process: lists name, role, date, the check-in time in 12-hour Arabic format and the Google Maps link.
   * Raw coordinates are intentionally NOT included (the map link already carries them).
   *
   * @param user - The employee (name and role are shown).
   * @param record - The saved check-in (date, time, map link).
   * @returns Multi-line Arabic text.
   * @throws Nothing.
   */
  private buildTelegramMessage(user: AuthUser, record: AttendanceRecord): string {
    return [
      '✅ تسجيل حضور جديد',
      `👤 الاسم: ${user.name}`,
      `💼 الصفة: ${ROLE_LABELS[user.role]} (${user.role})`,
      `📅 التاريخ: ${record.date}`,
      `🕐 الوقت: ${formatTime12hArabic(record.check_in_time)}`,
      `🗺️ الخريطة: ${record.map_url}`,
    ].join('\n');
  }

  /**
   * Builds the Google Maps link of a coordinate pair.
   *
   * @param latitude - Latitude as number.
   * @param longitude - Longitude as number.
   * @returns `https://www.google.com/maps?q=<lat>,<lng>`.
   * @throws Nothing.
   */
  private buildMapUrl(latitude: number, longitude: number): string {
    return `https://www.google.com/maps?q=${latitude},${longitude}`;
  }

  /**
   * Converts a model row into the API shape (DECIMAL strings become numbers, adds map_url).
   *
   * @param row - Attendance model instance.
   * @returns The public AttendanceRecord.
   * @throws Nothing.
   */
  private toRecord(row: Attendance): AttendanceRecord {
    const latitude = Number(row.latitude);
    const longitude = Number(row.longitude);
    return {
      id: row.id,
      user_id: row.user_id,
      date: row.date,
      check_in_time: row.check_in_time,
      latitude,
      longitude,
      map_url: this.buildMapUrl(latitude, longitude),
      created_at: row.created_at,
    };
  }

  /**
   * Picks only the safe public user fields (never the password hash).
   *
   * @param user - Any object carrying the user fields.
   * @returns `{ id, name, user_name, role }`.
   * @throws Nothing.
   */
  private toUserInfo(user: AttendanceUserInfo): AttendanceUserInfo {
    return { id: user.id, name: user.name, user_name: user.user_name, role: user.role };
  }

  /**
   * Builds the pagination block.
   *
   * @param page - Current 1-based page.
   * @param limit - Page size.
   * @param total - Total number of records across all pages.
   * @returns PaginationMeta (`total_pages` is 0 when there are no records).
   * @throws Nothing.
   */
  private buildPagination(page: number, limit: number, total: number): PaginationMeta {
    const total_pages = Math.ceil(total / limit);
    return { page, limit, total, total_pages, has_more: page < total_pages };
  }
}