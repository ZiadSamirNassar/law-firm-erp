import { IsISO8601, IsOptional, Matches } from 'class-validator';

/** Query of GET /attendance/daily. */
export class DailyAttendanceQueryDto {
  /** Day to list, `YYYY-MM-DD`. Defaults to today's server date. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be in YYYY-MM-DD format' })
  @IsISO8601({ strict: true }, { message: 'date must be a valid calendar date' })
  date?: string;
}