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
import {
  AttendanceStatus,
  formatTime12hArabic,
  getServerDateTime,
  resolveTimeZone,
  UserRole,
} from '../../utils/index.js';
import { TelegramNotificationService } from '../telegram/telegram-notification.service.js';
import type { AttendanceHistoryQueryDto, CheckInDto } from './dto/index.js';

const ALREADY_CHECKED_IN = 'لقد قمت بتسجيل الحضور اليوم بالفعل';
const ALREADY_ABSENT = 'لقد قمت بتسجيل الغياب اليوم بالفعل';
const CHECK_IN_AFTER_ABSENT = 'لا يمكن تسجيل الحضور لأنك سجّلت الغياب اليوم';
const ABSENT_AFTER_CHECK_IN = 'لا يمكن تسجيل الغياب لأنك سجّلت حضورك اليوم بالفعل';
const CHECK_OUT_WITHOUT_CHECK_IN = 'لا يمكن تسجيل الانصراف قبل تسجيل الحضور اليوم';
const CHECK_OUT_AFTER_ABSENT = 'لا يمكن تسجيل الانصراف لأنك سجّلت الغياب اليوم';
const ALREADY_CHECKED_OUT = 'لقد قمت بتسجيل الانصراف اليوم بالفعل';
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 15;

const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.ADMIN]: 'مدير النظام',
  [UserRole.LAWYER]: 'محامي',
  [UserRole.SECRETARY]: 'سكرتارية',
};

type AttendanceEvent = 'CHECK_IN' | 'CHECK_OUT' | 'ABSENT';

/** Daily attendance logic: GPS check-in, check-out and absence marking (one record per user per day). */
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
   *  2. Rejects if the user already has a record today (already checked in, or marked absent).
   *  3. Rounds the coordinates to 8 decimals and inserts a PRESENT record; a race between two
   *     simultaneous requests is caught through the (user_id, date) unique index.
   *  4. Sends the Telegram alert (fail-safe: it can never fail the check-in).
   *
   * @param user - Authenticated user (`id`, `name`, `role` are used).
   * @param dto - `{ latitude, longitude }` already validated.
   * @returns `{ message: string; attendance: AttendanceRecord }`.
   * @throws ConflictException - If the user already checked in today, or was marked absent today.
   */
  async checkIn(
    user: AuthUser,
    dto: CheckInDto,
  ): Promise<{ message: string; attendance: AttendanceRecord }> {
    const { date, time } = getServerDateTime(this.timeZone);

    const existing = await this.attendanceRepository.findTodayByUserId(user.id, date);
    if (existing) {
      throw new ConflictException(
        existing.status === AttendanceStatus.ABSENT ? CHECK_IN_AFTER_ABSENT : ALREADY_CHECKED_IN,
      );
    }

    let saved: Attendance;
    try {
      saved = await this.attendanceRepository.create({
        user_id: user.id,
        date,
        status: AttendanceStatus.PRESENT,
        check_in_time: time,
        check_out_time: null,
        latitude: Number(dto.latitude.toFixed(8)),
        longitude: Number(dto.longitude.toFixed(8)),
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw await this.buildRaceConflict(user.id, date, ALREADY_CHECKED_IN, CHECK_IN_AFTER_ABSENT);
      }
      throw error;
    }

    const attendance = this.toRecord(saved);
    await this.sendNotifications('CHECK_IN', user, attendance);

    return { message: 'تم تسجيل الحضور بنجاح', attendance };
  }

  /**
   * Records today's check-out for the logged-in employee.
   *
   * Process:
   *  1. Reads today's date/time from the SERVER clock (client values are never used).
   *  2. Loads today's record: rejects if there is none (no check-in), if it is ABSENT,
   *     or if a check-out was already stored.
   *  3. Stores `check_out_time` with an atomic conditional update (`status = PRESENT AND check_out_time IS NULL`),
   *     so two simultaneous requests cannot both succeed.
   *  4. Reloads the record and sends the Telegram alert (fail-safe).
   *
   * @param user - Authenticated user (`id`, `name`, `role` are used).
   * @returns `{ message: string; attendance: AttendanceRecord }` with the updated record.
   * @throws ConflictException - If the user has not checked in today, was marked absent today, or already checked out today.
   * @throws NotFoundException - If the record disappears between the update and the reload (should not happen).
   */
  async checkOut(user: AuthUser): Promise<{ message: string; attendance: AttendanceRecord }> {
    const { date, time } = getServerDateTime(this.timeZone);

    const existing = await this.attendanceRepository.findTodayByUserId(user.id, date);
    if (!existing) {
      throw new ConflictException(CHECK_OUT_WITHOUT_CHECK_IN);
    }
    if (existing.status === AttendanceStatus.ABSENT) {
      throw new ConflictException(CHECK_OUT_AFTER_ABSENT);
    }
    if (existing.check_out_time) {
      throw new ConflictException(ALREADY_CHECKED_OUT);
    }

    const updated = await this.attendanceRepository.markCheckOut(existing.id, time);
    if (!updated) {
      throw new ConflictException(ALREADY_CHECKED_OUT);
    }

    const fresh = await this.attendanceRepository.findById(existing.id);
    if (!fresh) {
      throw new NotFoundException('Attendance record not found');
    }

    const attendance = this.toRecord(fresh);
    await this.sendNotifications('CHECK_OUT', user, attendance);

    return { message: 'تم تسجيل الانصراف بنجاح', attendance };
  }

  /**
   * Marks today as ABSENT for the logged-in employee.
   *
   * Process:
   *  1. Reads today's date from the SERVER clock.
   *  2. Rejects if any record already exists today (already absent, or already checked in).
   *  3. Inserts an ABSENT record with `check_in_time`, `check_out_time`, `latitude` and `longitude` all NULL;
   *     a race is caught through the (user_id, date) unique index.
   *  4. Sends the Telegram alert (fail-safe).
   *
   * @param user - Authenticated user (`id`, `name`, `role` are used).
   * @returns `{ message: string; attendance: AttendanceRecord }` with the ABSENT record.
   * @throws ConflictException - If the user already marked absence today, or already checked in today.
   */
  async markAbsent(user: AuthUser): Promise<{ message: string; attendance: AttendanceRecord }> {
    const { date } = getServerDateTime(this.timeZone);

    const existing = await this.attendanceRepository.findTodayByUserId(user.id, date);
    if (existing) {
      throw new ConflictException(
        existing.status === AttendanceStatus.ABSENT ? ALREADY_ABSENT : ABSENT_AFTER_CHECK_IN,
      );
    }

    let saved: Attendance;
    try {
      saved = await this.attendanceRepository.create({
        user_id: user.id,
        date,
        status: AttendanceStatus.ABSENT,
        check_in_time: null,
        check_out_time: null,
        latitude: null,
        longitude: null,
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw await this.buildRaceConflict(user.id, date, ABSENT_AFTER_CHECK_IN, ALREADY_ABSENT);
      }
      throw error;
    }

    const attendance = this.toRecord(saved);
    await this.sendNotifications('ABSENT', user, attendance);

    return { message: 'تم تسجيل الغياب بنجاح', attendance };
  }

  /**
   * Returns the logged-in employee's status for today plus their paginated history.
   *
   * Process: computes today's server date, loads today's record (if any), then loads the requested
   * page of records ordered by newest date first.
   *
   * @param userId - ID of the authenticated user.
   * @param query - `{ page?, limit? }` (defaults 1 and 15).
   * @returns `{ today: { date, checked_in, checked_out, absent, record }, items, pagination }`.
   *          `checked_in` is true only for a PRESENT record; `absent` is true only for an ABSENT record.
   * @throws Nothing.
   */
  async getMyAttendance(
    userId: number,
    query: AttendanceHistoryQueryDto,
  ): Promise<
    {
      today: {
        date: string;
        checked_in: boolean;
        checked_out: boolean;
        absent: boolean;
        record: AttendanceRecord | null;
      };
    } & PaginatedResult<AttendanceRecord>
  > {
    const { date } = getServerDateTime(this.timeZone);
    const todayRecord = await this.attendanceRepository.findTodayByUserId(userId, date);
    const history = await this.getHistoryPage(userId, query);

    const isPresent = todayRecord?.status === AttendanceStatus.PRESENT;
    return {
      today: {
        date,
        checked_in: isPresent,
        checked_out: isPresent && !!todayRecord?.check_out_time,
        absent: todayRecord?.status === AttendanceStatus.ABSENT,
        record: todayRecord ? this.toRecord(todayRecord) : null,
      },
      ...history,
    };
  }

  /**
   * ADMIN: lists every record (PRESENT and ABSENT) of one day with the employee details.
   *
   * Process: uses the given date or today's server date, then loads all records with their users.
   *
   * @param date - Optional `YYYY-MM-DD` (already validated); defaults to today's server date.
   * @returns `{ date: string; total: number; items: AdminAttendanceRecord[] }`; PRESENT first by check-in time, then ABSENT.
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
   * ADMIN: returns one employee's paginated attendance history with their basic info.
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
   * Builds the right ConflictException after a unique-index race (two simultaneous requests).
   *
   * Process: re-reads today's record that won the race and picks the message by its status.
   *
   * @param userId - Owner of the record.
   * @param date - Day in 'YYYY-MM-DD' format.
   * @param messageIfPresent - Message to use when the winning record is PRESENT.
   * @param messageIfAbsent - Message to use when the winning record is ABSENT.
   * @returns A ConflictException ready to be thrown.
   * @throws Nothing.
   */
  private async buildRaceConflict(
    userId: number,
    date: string,
    messageIfPresent: string,
    messageIfAbsent: string,
  ): Promise<ConflictException> {
    const winner = await this.attendanceRepository.findTodayByUserId(userId, date);
    return new ConflictException(
      winner?.status === AttendanceStatus.ABSENT ? messageIfAbsent : messageIfPresent,
    );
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
   * Sends the Telegram message of an attendance event to every active admin AND to the employee. Never throws.
   *
   * Process: builds ONE plain-text Arabic message (no parse_mode, so names cannot break formatting) and sends it
   * in parallel to the admins (those with a linked Telegram) and to the employee (only if their own Telegram is
   * linked and the account is active). It is awaited on purpose: serverless platforms (Vercel) may freeze the
   * function right after the response, which would drop a fire-and-forget request.
   *
   * @param event - 'CHECK_IN' | 'CHECK_OUT' | 'ABSENT'.
   * @param user - The employee (also the recipient of the confirmation).
   * @param record - The saved/updated record.
   * @returns Resolves when delivery finished or failed (failures are only logged).
   * @throws Nothing: any error is caught and logged as a warning.
   */
  private async sendNotifications(
    event: AttendanceEvent,
    user: AuthUser,
    record: AttendanceRecord,
  ): Promise<void> {
    try {
      const message = this.buildTelegramMessage(event, user, record);
      const [adminsDelivered, employeeDelivered] = await Promise.all([
        this.notifier.sendToAdmins(message),
        this.notifier.sendToUser(user.id, message),
      ]);

      if (adminsDelivered === 0) {
        this.logger.warn(`${event} alert for user ${user.id} was not delivered to any admin`);
      }
      if (!employeeDelivered) {
        this.logger.warn(`${event} confirmation was not delivered to user ${user.id} (Telegram not linked or failed)`);
      }
    } catch (error) {
      this.logger.warn(`${event} notifications failed: ${(error as Error).message}`);
    }
  }

  /**
   * Builds the Telegram message text of an attendance event.
   *
   * Process: lists name, role and date, then the event-specific lines
   * (check-in: time + map link; check-out: check-in and check-out times; absent: absence line).
   * Raw coordinates are intentionally NOT included (the map link already carries them).
   *
   * @param event - 'CHECK_IN' | 'CHECK_OUT' | 'ABSENT'.
   * @param user - The employee (name and role are shown).
   * @param record - The saved/updated record.
   * @returns Multi-line Arabic text.
   * @throws Nothing.
   */
  private buildTelegramMessage(
    event: AttendanceEvent,
    user: AuthUser,
    record: AttendanceRecord,
  ): string {
    const header = [
      `👤 الاسم: ${user.name}`,
      `💼 الصفة: ${ROLE_LABELS[user.role]} (${user.role})`,
      `📅 التاريخ: ${record.date}`,
    ];

    if (event === 'ABSENT') {
      return ['⚠️ تسجيل غياب', ...header, '📌 الحالة: غائب'].join('\n');
    }

    if (event === 'CHECK_OUT') {
      return [
        '🏁 تسجيل انصراف جديد',
        ...header,
        `🕐 وقت الحضور: ${this.formatTime(record.check_in_time)}`,
        `🕔 وقت الانصراف: ${this.formatTime(record.check_out_time)}`,
      ].join('\n');
    }

    return [
      '✅ تسجيل حضور جديد',
      ...header,
      `🕐 الوقت: ${this.formatTime(record.check_in_time)}`,
      `🗺️ الخريطة: ${record.map_url ?? '-'}`,
    ].join('\n');
  }

  /**
   * Formats a nullable HH:mm:ss time as a 12-hour Arabic time.
   *
   * @param time - Time string or null.
   * @returns The formatted time, or '-' when null.
   * @throws Nothing.
   */
  private formatTime(time: string | null): string {
    return time ? formatTime12hArabic(time) : '-';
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
   * Converts a model row into the API shape (DECIMAL strings become numbers, adds map_url when coordinates exist).
   *
   * @param row - Attendance model instance.
   * @returns The public AttendanceRecord; coordinates, times and `map_url` are null where the row has none (ABSENT).
   * @throws Nothing.
   */
  private toRecord(row: Attendance): AttendanceRecord {
    const latitude = row.latitude === null ? null : Number(row.latitude);
    const longitude = row.longitude === null ? null : Number(row.longitude);
    return {
      id: row.id,
      user_id: row.user_id,
      date: row.date,
      status: row.status,
      check_in_time: row.check_in_time,
      check_out_time: row.check_out_time,
      latitude,
      longitude,
      map_url:
        latitude !== null && longitude !== null ? this.buildMapUrl(latitude, longitude) : null,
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