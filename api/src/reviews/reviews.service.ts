import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  // Anyone: all reviews for a book, plus the average rating
  async findForBook(bookId: number) {
    await this.ensureBookExists(bookId);

    const [reviews, stats] = await Promise.all([
      this.prisma.review.findMany({
        where: { bookId },
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.review.aggregate({
        where: { bookId },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    return {
      averageRating:
        stats._avg.rating === null
          ? null
          : Math.round(stats._avg.rating * 10) / 10,
      reviewCount: stats._count.rating,
      reviews,
    };
  }

  // Logged-in user: leave one review per book
  async create(userId: number, bookId: number, dto: CreateReviewDto) {
    await this.ensureBookExists(bookId);

    try {
      return await this.prisma.review.create({
        data: {
          userId,
          bookId,
          rating: dto.rating,
          comment: dto.comment?.trim() || null,
        },
        include: { user: { select: { id: true, name: true } } },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('You have already reviewed this book');
      }
      throw error;
    }
  }

  // Owner or librarian: delete a review
  async remove(id: number, user: { id: number; role: string }) {
    const review = await this.prisma.review.findUnique({ where: { id } });

    if (!review) {
      throw new NotFoundException(`Review ${id} not found`);
    }

    if (review.userId !== user.id && user.role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only delete your own reviews');
    }

    await this.prisma.review.delete({ where: { id } });
  }

  private async ensureBookExists(bookId: number) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });

    if (!book) {
      throw new NotFoundException(`Book with id ${bookId} not found`);
    }
  }
}
