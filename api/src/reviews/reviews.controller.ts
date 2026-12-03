import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewsService } from './reviews.service';

// The shape JwtStrategy.validate() puts on req.user
interface AuthenticatedRequest {
  user: { id: number; email: string; role: string };
}

@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // Public: read the reviews for a book
  @Get('books/:bookId/reviews')
  findForBook(@Param('bookId', ParseIntPipe) bookId: number) {
    return this.reviewsService.findForBook(bookId);
  }

  // Patrons only: review a book (the user id comes from the token)
  @Post('books/:bookId/reviews')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.PATRON)
  create(
    @Req() req: AuthenticatedRequest,
    @Param('bookId', ParseIntPipe) bookId: number,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(req.user.id, bookId, dto);
  }

  // Owner or librarian: delete a review
  @Delete('reviews/:id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.reviewsService.remove(id, req.user);
  }
}
