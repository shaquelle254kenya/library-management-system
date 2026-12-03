import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SaveBookContentDto } from './dto/save-book-content.dto';
import { LoansService } from './loans.service';

// The shape JwtStrategy.validate() puts on req.user
interface AuthenticatedRequest {
  user: { id: number; email: string; role: string };
}

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard) // logged in, then the role is checked
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  // Patron: ask to return a borrowed book
  @Patch('borrow-requests/:id/return-request')
  @Roles(Role.PATRON)
  requestReturn(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    // The user id comes from the verified token, never from the request
    return this.loansService.requestReturn(req.user.id, id);
  }

  // Patron with an approved request: read the book
  @Get('books/:id/read')
  @Roles(Role.PATRON)
  read(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.loansService.readBook(req.user.id, id);
  }

  // Librarian: upload the full text of a book
  @Put('books/:id/content')
  @Roles(Role.LIBRARIAN)
  saveContent(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SaveBookContentDto,
  ) {
    return this.loansService.saveContent(id, dto.text);
  }
}
