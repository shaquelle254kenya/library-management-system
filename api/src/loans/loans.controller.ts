import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { LoansService } from './loans.service';

// The shape JwtStrategy.validate() puts on req.user
interface AuthenticatedRequest {
  user: { id: number; email: string; role: string };
}

@Controller()
@UseGuards(JwtAuthGuard) // every route here needs a logged-in user
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  // Patron: ask to return a borrowed book
  @Patch('borrow-requests/:id/return-request')
  requestReturn(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    // The user id comes from the verified token, never from the request
    return this.loansService.requestReturn(req.user.id, id);
  }

  // Patron with an approved request, or a librarian: read the book
  @Get('books/:id/read')
  read(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.loansService.readBook(req.user, id);
  }
}
