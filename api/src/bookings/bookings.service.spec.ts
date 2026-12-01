import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from './bookings.service';

const HOUR = 60 * 60 * 1000;

// Builds a booking slot: starts startsInHours from now and lasts lengthHours
function slot(startsInHours: number, lengthHours: number) {
  const start = new Date(Date.now() + startsInHours * HOUR);
  const end = new Date(start.getTime() + lengthHours * HOUR);
  return { spaceId: 1, startTime: start.toISOString(), endTime: end.toISOString() };
}

describe('BookingsService', () => {
  let service: BookingsService;

  const prismaMock = {
    space: { findUnique: jest.fn() },
    booking: { findFirst: jest.fn(), create: jest.fn(), findMany: jest.fn() },
    $transaction: jest.fn(),
  };

  beforeEach(() => {
    jest.resetAllMocks();
    // Run the transaction callback straight away, using the same fake database
    prismaMock.$transaction.mockImplementation((callback) =>
      callback(prismaMock),
    );
    service = new BookingsService(prismaMock as unknown as PrismaService);
  });

  it('creates a booking when the slot is free', async () => {
    prismaMock.space.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.booking.findFirst.mockResolvedValue(null);
    prismaMock.booking.create.mockResolvedValue({ id: 10 });

    const result = await service.create(7, slot(24, 2));

    expect(result).toEqual({ id: 10 });
    expect(prismaMock.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 7, spaceId: 1 }),
      }),
    );
  });

  it('throws ConflictException when the slot overlaps a booking', async () => {
    prismaMock.space.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.booking.findFirst.mockResolvedValue({ id: 5 });

    await expect(service.create(7, slot(24, 2))).rejects.toThrow(
      ConflictException,
    );
    expect(prismaMock.booking.create).not.toHaveBeenCalled();
  });

  it('checks for overlaps with strict comparisons, so back-to-back slots are allowed', async () => {
    const dto = slot(24, 2);
    prismaMock.space.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.booking.findFirst.mockResolvedValue(null);
    prismaMock.booking.create.mockResolvedValue({ id: 10 });

    await service.create(7, dto);

    expect(prismaMock.booking.findFirst).toHaveBeenCalledWith({
      where: {
        spaceId: 1,
        status: 'CONFIRMED',
        startTime: { lt: new Date(dto.endTime) },
        endTime: { gt: new Date(dto.startTime) },
      },
    });
  });

  it('rejects an end time that is not after the start time', async () => {
    const dto = slot(24, 2);
    dto.endTime = dto.startTime;

    await expect(service.create(7, dto)).rejects.toThrow(BadRequestException);
  });

  it('rejects a booking that starts in the past', async () => {
    await expect(service.create(7, slot(-3, 1))).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects a booking longer than 4 hours', async () => {
    await expect(service.create(7, slot(24, 5))).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws NotFoundException when the space does not exist', async () => {
    prismaMock.space.findUnique.mockResolvedValue(null);

    await expect(service.create(7, slot(24, 2))).rejects.toThrow(
      NotFoundException,
    );
  });
});
