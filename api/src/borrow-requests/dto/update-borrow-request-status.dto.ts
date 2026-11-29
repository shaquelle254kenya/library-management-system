import { BorrowStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateBorrowRequestStatusDto {
  // Must be one of: PENDING, APPROVED, REJECTED, RETURNED
  @IsEnum(BorrowStatus)
  status: BorrowStatus;
}
