import {
  Body,
  Controller,
  Get,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

// The shape JwtStrategy.validate() puts on req.user
interface AuthenticatedRequest {
  user: { id: number; email: string; role: string };
}

@Controller('bookings')
@UseGuards(JwtAuthGuard) // every route here needs a logged-in user
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  // Patron: book a space. A clash with an existing booking returns 409
  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.PATRON)
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateBookingDto) {
    // The user id comes from the verified token, never from the request body
    return this.bookingsService.create(req.user.id, dto);
  }

  // Patron: see my own bookings
  @Get('mine')
  @UseGuards(RolesGuard)
  @Roles(Role.PATRON)
  findMine(@Req() req: AuthenticatedRequest) {
    return this.bookingsService.findMine(req.user.id);
  }

  // Admin: view all bookings, e.g. GET /bookings?spaceId=2
  @Get()
  @UseGuards(RolesGuard)
  @Roles(Role.LIBRARIAN)
  findAll(
    @Query('spaceId', new ParseIntPipe({ optional: true })) spaceId?: number,
  ) {
    return this.bookingsService.findAll(spaceId);
  }
}
