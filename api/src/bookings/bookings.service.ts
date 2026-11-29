import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const MAX_BOOKING_HOURS = 4;
const MS_PER_HOUR = 60 * 60 * 1000;

// Never send the user's password hash back to the client
const bookingInclude = {
  space: { select: { id: true, name: true, capacity: true } },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.BookingInclude;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  // Patron: book a space for a time slot
  async create(userId: number, dto: CreateBookingDto) {
    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);

    if (endTime <= startTime) {
      throw new BadRequestException('The end time must be after the start time');
    }

    if (startTime < new Date()) {
      throw new BadRequestException('You cannot book a time in the past');
    }

    if (endTime.getTime() - startTime.getTime() > MAX_BOOKING_HOURS * MS_PER_HOUR) {
      throw new BadRequestException(
        `A booking can be at most ${MAX_BOOKING_HOURS} hours long`,
      );
    }

    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });

    if (!space) {
      throw new NotFoundException(`Space with id ${dto.spaceId} not found`);
    }

    try {
      // The check and the create happen together, so two requests
      // for the same slot cannot both pass the check
      return await this.prisma.$transaction(
        async (tx) => {
          // Two slots overlap when each one starts before the other ends
          const clash = await tx.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              status: BookingStatus.CONFIRMED,
              startTime: { lt: endTime },
              endTime: { gt: startTime },
            },
          });

          if (clash) {
            throw new ConflictException(
              'That space is already booked for part of this time. Please choose another time.',
            );
          }

          return tx.booking.create({
            data: { userId, spaceId: dto.spaceId, startTime, endTime },
            include: bookingInclude,
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      // P2034: two bookings collided at the same moment, and this one lost
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'That time was just booked by someone else. Please try again.',
        );
      }
      throw error;
    }
  }

  // Patron: see my own bookings
  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: bookingInclude,
      orderBy: { startTime: 'asc' },
    });
  }

  // Librarian: view all bookings, optionally for one space
  findAll(spaceId?: number) {
    return this.prisma.booking.findMany({
      where: spaceId ? { spaceId } : {},
      include: bookingInclude,
      orderBy: { startTime: 'asc' },
    });
  }
}
