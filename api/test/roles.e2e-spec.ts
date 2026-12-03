import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// The app needs a secret to sign tokens. This one is only for tests.
process.env.JWT_SECRET = 'e2e-test-secret-not-for-production';

describe('Patron and librarian separation (e2e)', () => {
  let app: INestApplication;
  let patronToken: string;
  let librarianToken: string;

  beforeAll(async () => {
    // The guards reject these requests before any database call is made,
    // so an empty object is enough as a fake database
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    app = moduleRef.createNestApplication();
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

  afterAll(async () => {
    await app.close();
  });

  describe('librarians cannot use patron features', () => {
    it('cannot send a borrow request', async () => {
      await request(app.getHttpServer())
        .post('/borrow-requests')
        .set('Authorization', `Bearer ${librarianToken}`)
        .send({ bookIds: [1] })
        .expect(403);
    });

    it('cannot book a space', async () => {
      await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${librarianToken}`)
        .send({
          spaceId: 1,
          startTime: '2030-01-01T09:00:00Z',
          endTime: '2030-01-01T10:00:00Z',
        })
        .expect(403);
    });

    it('cannot post a review', async () => {
      await request(app.getHttpServer())
        .post('/books/1/reviews')
        .set('Authorization', `Bearer ${librarianToken}`)
        .send({ rating: 5 })
        .expect(403);
    });

    it('cannot read a borrower\'s book', async () => {
      await request(app.getHttpServer())
        .get('/books/1/read')
        .set('Authorization', `Bearer ${librarianToken}`)
        .expect(403);
    });

    it('cannot request a return', async () => {
      await request(app.getHttpServer())
        .patch('/borrow-requests/1/return-request')
        .set('Authorization', `Bearer ${librarianToken}`)
        .expect(403);
    });
  });

  describe('patrons cannot use librarian features', () => {
    it('cannot upload book text', async () => {
      await request(app.getHttpServer())
        .put('/books/1/content')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({ text: 'Some text' })
        .expect(403);
    });

    it('cannot list all bookings', async () => {
      await request(app.getHttpServer())
        .get('/bookings')
        .set('Authorization', `Bearer ${patronToken}`)
        .expect(403);
    });

    it('cannot list all borrow requests', async () => {
      await request(app.getHttpServer())
        .get('/borrow-requests')
        .set('Authorization', `Bearer ${patronToken}`)
        .expect(403);
    });
  });

  describe('logged-out visitors', () => {
    it('cannot read a book', async () => {
      await request(app.getHttpServer()).get('/books/1/read').expect(401);
    });

    it('cannot upload book text', async () => {
      await request(app.getHttpServer())
        .put('/books/1/content')
        .send({ text: 'Some text' })
        .expect(401);
    });
  });
});
