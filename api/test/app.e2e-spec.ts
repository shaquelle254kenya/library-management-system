import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// The app needs a secret to sign tokens. This one is only for tests.
process.env.JWT_SECRET = 'e2e-test-secret-not-for-production';

const HOUR = 60 * 60 * 1000;

describe('Library API (e2e)', () => {
  let app: INestApplication;
  let patronToken: string;
  let librarianToken: string;

  // A fake database, so the tests never touch real data
  const prismaMock = {
    genre: { findMany: jest.fn(), findUnique: jest.fn() },
    book: { create: jest.fn() },
    user: { findUnique: jest.fn(), create: jest.fn() },
    space: { findUnique: jest.fn() },
    booking: { findFirst: jest.fn(), create: jest.fn() },
    borrowRequest: { findMany: jest.fn() },
    $transaction: jest.fn(),
  };

  // A booking slot tomorrow, 2 hours long
  function tomorrowSlot() {
    const start = new Date(Date.now() + 24 * HOUR);
    const end = new Date(start.getTime() + 2 * HOUR);
    return {
      spaceId: 1,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
    };
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    // Same validation as the real app (see main.ts)
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    const jwtService = moduleRef.get(JwtService, { strict: false });
    patronToken = jwtService.sign({
      sub: 2,
      email: 'patron@test.com',
      role: 'PATRON',
    });
    librarianToken = jwtService.sign({
      sub: 1,
      email: 'librarian@test.com',
      role: 'LIBRARIAN',
    });
  });

  beforeEach(() => {
    jest.resetAllMocks();
    prismaMock.$transaction.mockImplementation((callback) =>
      callback(prismaMock),
    );
  });

  afterAll(async () => {
    await app.close();
  });

  describe('public routes', () => {
    it('GET /genres works without logging in', async () => {
      prismaMock.genre.findMany.mockResolvedValue([]);

      await request(app.getHttpServer()).get('/genres').expect(200);
    });
  });

  describe('role checks', () => {
    const validBook = {
      title: 'Test Book',
      author: 'Test Author',
      isbn: 'ISBN-12345',
      totalCopies: 2,
      genreId: 1,
    };

    it('POST /books without a token returns 401', async () => {
      await request(app.getHttpServer())
        .post('/books')
        .send(validBook)
        .expect(401);
    });

    it('POST /books as a patron returns 403', async () => {
      await request(app.getHttpServer())
        .post('/books')
        .set('Authorization', `Bearer ${patronToken}`)
        .send(validBook)
        .expect(403);
    });

    it('POST /books as a librarian with an invalid body returns 400', async () => {
      await request(app.getHttpServer())
        .post('/books')
        .set('Authorization', `Bearer ${librarianToken}`)
        .send({ title: '' })
        .expect(400);
    });

    it('POST /books as a librarian with a valid body returns 201', async () => {
      prismaMock.genre.findUnique.mockResolvedValue({ id: 1 });
      prismaMock.book.create.mockResolvedValue({ id: 20, ...validBook });

      await request(app.getHttpServer())
        .post('/books')
        .set('Authorization', `Bearer ${librarianToken}`)
        .send(validBook)
        .expect(201);
    });

    it('GET /borrow-requests (admin route) is 403 for a patron and 200 for a librarian', async () => {
      prismaMock.borrowRequest.findMany.mockResolvedValue([]);

      await request(app.getHttpServer())
        .get('/borrow-requests')
        .set('Authorization', `Bearer ${patronToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .get('/borrow-requests')
        .set('Authorization', `Bearer ${librarianToken}`)
        .expect(200);
    });
  });

  describe('auth', () => {
    it('registers a PATRON and ignores a role sent in the body', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue({
        id: 5,
        email: 'new@test.com',
        name: 'New User',
        role: 'PATRON',
      });

      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'New User',
          email: 'new@test.com',
          password: 'Password123!',
          role: 'LIBRARIAN', // an attempt to sign up as a librarian
        })
        .expect(201);

      expect(response.body.access_token).toBeDefined();
      expect(response.body.user.password).toBeUndefined();

      const savedData = prismaMock.user.create.mock.calls[0][0].data;
      expect(savedData).not.toHaveProperty('role');
      // The password is stored hashed, never as plain text
      expect(savedData.password).not.toBe('Password123!');
    });

    it('login with the wrong password returns 401', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 3,
        email: 'user@test.com',
        name: 'User',
        role: 'PATRON',
        password: await bcrypt.hash('Correct123!', 4),
      });

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'user@test.com', password: 'Wrong12345!' })
        .expect(401);
    });

    it('login with the right password returns a token', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 3,
        email: 'user@test.com',
        name: 'User',
        role: 'PATRON',
        password: await bcrypt.hash('Correct123!', 4),
      });

      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'user@test.com', password: 'Correct123!' })
        .expect(200);

      expect(response.body.access_token).toBeDefined();
    });
  });

  describe('space bookings', () => {
    it('POST /bookings returns 201 when the slot is free', async () => {
      prismaMock.space.findUnique.mockResolvedValue({ id: 1 });
      prismaMock.booking.findFirst.mockResolvedValue(null);
      prismaMock.booking.create.mockResolvedValue({ id: 1 });

      await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${patronToken}`)
        .send(tomorrowSlot())
        .expect(201);
    });

    it('POST /bookings returns 409 when the slot clashes', async () => {
      prismaMock.space.findUnique.mockResolvedValue({ id: 1 });
      prismaMock.booking.findFirst.mockResolvedValue({ id: 99 });

      await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${patronToken}`)
        .send(tomorrowSlot())
        .expect(409);
    });

    it('POST /bookings without a token returns 401', async () => {
      await request(app.getHttpServer())
        .post('/bookings')
        .send(tomorrowSlot())
        .expect(401);
    });
  });
});
