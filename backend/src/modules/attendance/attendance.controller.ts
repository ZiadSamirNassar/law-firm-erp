import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthUser, CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '../../common/index.js';
import { UserRole } from '../../utils/index.js';
import { AttendanceService } from './attendance.service.js';
import { AttendanceHistoryQueryDto, CheckInDto, DailyAttendanceQueryDto } from './dto/index.js';

@Controller('attendance')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  /**
   * POST /attendance/check-in — LAWYER and SECRETARY only (ADMIN gets 403).
   *
   * Process: records today's check-in (status PRESENT) with server-generated date/time, then notifies admins and the employee on Telegram.
   *
   * @param user - Authenticated user from the JWT.
   * @param dto - `{ latitude, longitude }`.
   * @returns `{ message, attendance }` with status 201.
   * @throws BadRequestException - Invalid or out-of-range coordinates.
   * @throws ForbiddenException - Role not allowed.
   * @throws ConflictException - Already checked in today, or already marked absent today.
   */
  @Post('check-in')
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.LAWYER, UserRole.SECRETARY)
  checkIn(@CurrentUser() user: AuthUser, @Body() dto: CheckInDto) {
    return this.attendanceService.checkIn(user, dto);
  }

  /**
   * POST /attendance/check-out — LAWYER and SECRETARY only (ADMIN gets 403).
   *
   * Process: stores the server time as `check_out_time` on today's PRESENT record (no request body), then notifies on Telegram.
   *
   * @param user - Authenticated user from the JWT.
   * @returns `{ message, attendance }` with status 200 (the updated record).
   * @throws ForbiddenException - Role not allowed.
   * @throws ConflictException - Not checked in today, marked absent today, or already checked out today.
   */
  @Post('check-out')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.LAWYER, UserRole.SECRETARY)
  checkOut(@CurrentUser() user: AuthUser) {
    return this.attendanceService.checkOut(user);
  }

  /**
   * POST /attendance/absent — LAWYER and SECRETARY only (ADMIN gets 403).
   *
   * Process: creates today's ABSENT record (times and coordinates NULL; no request body), then notifies on Telegram.
   *
   * @param user - Authenticated user from the JWT.
   * @returns `{ message, attendance }` with status 201.
   * @throws ForbiddenException - Role not allowed.
   * @throws ConflictException - Already marked absent today, or already checked in today.
   */
  @Post('absent')
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.LAWYER, UserRole.SECRETARY)
  markAbsent(@CurrentUser() user: AuthUser) {
    return this.attendanceService.markAbsent(user);
  }

  /**
   * GET /attendance/me — LAWYER and SECRETARY only.
   *
   * Process: returns today's status (checked in / checked out / absent) and a page of the user's own history (newest first).
   *
   * @param userId - ID of the authenticated user.
   * @param query - `{ page?, limit? }` (default limit 15).
   * @returns `{ today: { date, checked_in, checked_out, absent, record }, items, pagination }`.
   * @throws BadRequestException - Invalid page/limit.
   * @throws ForbiddenException - Role not allowed.
   */
  @Get('me')
  @Roles(UserRole.LAWYER, UserRole.SECRETARY)
  getMine(@CurrentUser('id') userId: number, @Query() query: AttendanceHistoryQueryDto) {
    return this.attendanceService.getMyAttendance(userId, query);
  }

  /**
   * GET /attendance/daily — ADMIN only.
   *
   * Process: lists all records (PRESENT and ABSENT) of `?date=YYYY-MM-DD` (default: today's server date) with user details.
   *
   * @param query - `{ date? }`.
   * @returns `{ date, total, items }`.
   * @throws BadRequestException - Malformed or impossible date.
   * @throws ForbiddenException - Not ADMIN.
   */
  @Get('daily')
  @Roles(UserRole.ADMIN)
  getDaily(@Query() query: DailyAttendanceQueryDto) {
    return this.attendanceService.getDailyAttendance(query.date);
  }

  /**
   * GET /attendance/users/:userId — ADMIN only.
   *
   * Process: returns the paginated attendance history (newest first) of the given employee with basic info.
   *
   * @param userId - Target user ID (path parameter, must be an integer).
   * @param query - `{ page?, limit? }` (default limit 15).
   * @returns `{ user, items, pagination }`.
   * @throws BadRequestException - Non-numeric `userId` or invalid pagination.
   * @throws ForbiddenException - Not ADMIN.
   * @throws NotFoundException - User does not exist.
   */
  @Get('users/:userId')
  @Roles(UserRole.ADMIN)
  getUserHistory(
    @Param('userId', ParseIntPipe) userId: number,
    @Query() query: AttendanceHistoryQueryDto,
  ) {
    return this.attendanceService.getUserAttendance(userId, query);
  }
}