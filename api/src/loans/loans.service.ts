import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LoansService {
  constructor(private readonly prisma: PrismaService) {}

  // Patron: ask the library to take a borrowed book back
  async requestReturn(userId: number, requestId: number) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new NotFoundException(`Borrow request ${requestId} not found`);
    }

    // Patrons can only act on their own requests
    if (request.userId !== userId) {
      throw new ForbiddenException(
        'You can only request a return for your own books',
      );
    }

    if (request.status !== BorrowStatus.APPROVED) {
      throw new BadRequestException(
        'You can only return a book you are currently borrowing',
      );
    }

    if (request.returnRequestedAt) {
      throw new ConflictException(
        'You have already asked to return this book',
      );
    }

    return this.prisma.borrowRequest.update({
      where: { id: requestId },
      data: { returnRequestedAt: new Date() },
      include: { book: { select: { id: true, title: true, author: true } } },
    });
  }

  // Patron with an approved request (or a librarian): read the book's text
  async readBook(user: { id: number; role: string }, bookId: number) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true, title: true, author: true },
    });

    if (!book) {
      throw new NotFoundException(`Book with id ${bookId} not found`);
    }

    if (user.role !== Role.LIBRARIAN) {
      // The patron must currently be borrowing this book
      const borrowing = await this.prisma.borrowRequest.findFirst({
        where: { userId: user.id, bookId, status: BorrowStatus.APPROVED },
        select: { id: true },
      });

      if (!borrowing) {
        throw new ForbiddenException(
          'You can read this book once a librarian approves your borrow request.',
        );
      }
    }

    const content = await this.prisma.bookContent.findUnique({
      where: { bookId },
    });

    if (!content) {
      throw new NotFoundException(
        'This title is not available to read online. Please collect it from the library.',
      );
    }

    return {
      id: book.id,
      title: book.title,
      author: book.author,
      text: content.text,
    };
  }
}
