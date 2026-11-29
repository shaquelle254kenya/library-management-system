import { IsDateString, IsInt, Min } from 'class-validator';

export class CreateBookingDto {
  @IsInt()
  @Min(1)
  spaceId: number;

  // ISO 8601 date-time, e.g. 2026-12-10T09:00:00Z
  @IsDateString()
  startTime: string;

  @IsDateString()
  endTime: string;
}
