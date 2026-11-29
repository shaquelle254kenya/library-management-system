import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestStatusDto } from './dto/update-borrow-request-status.dto';
import { calculateFine } from './fine-calculator';

const LOAN_DAYS = 14;
const FINE_PER_DAY = 10; // Kenya shillings per late day
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Which status changes are allowed
const ALLOWED_TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  PENDING: [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
  APPROVED: [BorrowStatus.RETURNED],
  REJECTED: [],
  RETURNED: [],
};

// Never send the user's password hash back to the client
const requestInclude = {
  book: { select: { id: true, title: true, author: true } },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.BorrowRequestInclude;

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  // Patron: create one borrow request for each book in the reading list
  async create(userId: number, dto: CreateBorrowRequestDto) {
    const books = await this.prisma.book.findMany({
      where: { id: { in: dto.bookIds } },
      select: { id: true, title: true },
    });

    if (books.length !== dto.bookIds.length) {
      const found = new Set(books.map((book) => book.id));
      const missing = dto.bookIds.filter((id) => !found.has(id));
      throw new NotFoundException(`Books not found: ${missing.join(', ')}`);
    }

    // A patron cannot have two open requests for the same book
    const open = await this.prisma.borrowRequest.findMany({
      where: {
        userId,
        bookId: { in: dto.bookIds },
        status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] },
      },
      include: { book: { select: { title: true } } },
    });

    if (open.length > 0) {
      const titles = open.map((request) => request.book.title).join(', ');
      throw new ConflictException(`You already have an open request for: ${titles}`);
    }

    // Create all the requests together, or none of them
    return this.prisma.$transaction(
      dto.bookIds.map((bookId) =>
        this.prisma.borrowRequest.create({
          data: { userId, bookId },
          include: requestInclude,
        }),
      ),
    );
  }

  // Patron: see my own requests
  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: requestInclude,
      orderBy: { requestedAt: 'desc' },
    });
  }

  // Librarian: list every request, optionally filtered by status
  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : {},
      include: requestInclude,
      orderBy: { requestedAt: 'desc' },
    });
  }

  // Librarian: move a request to a new status
  async updateStatus(id: number, dto: UpdateBorrowRequestStatusDto) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: { book: true },
    });

    if (!request) {
      throw new NotFoundException(`Borrow request ${id} not found`);
    }

    if (!ALLOWED_TRANSITIONS[request.status].includes(dto.status)) {
      throw new BadRequestException(
        `A ${request.status} request cannot be changed to ${dto.status}`,
      );
    }

    const data: Prisma.BorrowRequestUpdateInput = { status: dto.status };

    if (dto.status === BorrowStatus.APPROVED) {
      // Only approve if a copy is free
      const onLoan = await this.prisma.borrowRequest.count({
        where: { bookId: request.bookId, status: BorrowStatus.APPROVED },
      });

      if (onLoan >= request.book.totalCopies) {
        throw new ConflictException('No copies of this book are available');
      }

      // The server sets the due date, using its own clock
      data.dueDate = new Date(Date.now() + LOAN_DAYS * MS_PER_DAY);
    }

    if (dto.status === BorrowStatus.RETURNED) {
      // The server sets the return time and works out any fine
      const returnedAt = new Date();
      data.returnedAt = returnedAt;

      // An approved request always has a due date, but check to keep TypeScript happy
      if (request.dueDate) {
        data.fineAmount = calculateFine(
          request.dueDate,
          returnedAt,
          FINE_PER_DAY,
        );
      }
    }

    return this.prisma.borrowRequest.update({
      where: { id },
      data,
      include: requestInclude,
    });
  }
}
