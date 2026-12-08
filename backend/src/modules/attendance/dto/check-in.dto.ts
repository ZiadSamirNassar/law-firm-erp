import { Type } from 'class-transformer';
import { IsNumber, Max, Min } from 'class-validator';

/** Body of POST /attendance/check-in. Date and time are never accepted from the client. */
export class CheckInDto {
  /** GPS latitude, -90 to 90. Extra decimals are rounded to 8 by the service. */
  @Type(() => Number)
  @IsNumber({}, { message: 'latitude must be a valid number' })
  @Min(-90)
  @Max(90)
  latitude: number;

  /** GPS longitude, -180 to 180. Extra decimals are rounded to 8 by the service. */
  @Type(() => Number)
  @IsNumber({}, { message: 'longitude must be a valid number' })
  @Min(-180)
  @Max(180)
  longitude: number;
}