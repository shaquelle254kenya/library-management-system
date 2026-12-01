import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BorrowRequestsService } from './borrow-requests.service';

const DAY = 24 * 60 * 60 * 1000;

describe('BorrowRequestsService', () => {
  let service: BorrowRequestsService;

  const prismaMock = {
    book: { findMany: jest.fn() },
    borrowRequest: {
      findMany: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(() => {
    jest.resetAllMocks();
    // create() hands $transaction a list of operations, so just run them all
    prismaMock.$transaction.mockImplementation((operations) =>
      Promise.all(operations),
    );
    service = new BorrowRequestsService(
      prismaMock as unknown as PrismaService,
    );
  });

  describe('create', () => {
    it('creates one request for each book in the list', async () => {
      prismaMock.book.findMany.mockResolvedValue([
        { id: 1, title: 'A' },
        { id: 2, title: 'B' },
      ]);
      prismaMock.borrowRequest.findMany.mockResolvedValue([]);
      prismaMock.borrowRequest.create.mockResolvedValue({ id: 1 });

      await service.create(7, { bookIds: [1, 2] });

      expect(prismaMock.borrowRequest.create).toHaveBeenCalledTimes(2);
      expect(prismaMock.borrowRequest.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: { userId: 7, bookId: 1 } }),
      );
    });

    it('throws NotFoundException when a book does not exist', async () => {
      prismaMock.book.findMany.mockResolvedValue([{ id: 1, title: 'A' }]);

      await expect(service.create(7, { bookIds: [1, 2] })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('throws ConflictException when the patron already has an open request', async () => {
      prismaMock.book.findMany.mockResolvedValue([{ id: 1, title: 'A' }]);
      prismaMock.borrowRequest.findMany.mockResolvedValue([
        { book: { title: 'A' } },
      ]);

      await expect(service.create(7, { bookIds: [1] })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('updateStatus', () => {
    it('sets a due date about 14 days away when a request is approved', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: BorrowStatus.PENDING,
        bookId: 1,
        book: { totalCopies: 2 },
        dueDate: null,
      });
      prismaMock.borrowRequest.count.mockResolvedValue(0);
      prismaMock.borrowRequest.update.mockResolvedValue({});

      await service.updateStatus(1, { status: BorrowStatus.APPROVED });

      const data = prismaMock.borrowRequest.update.mock.calls[0][0].data;
      expect(data.status).toBe(BorrowStatus.APPROVED);
      expect(data.dueDate).toBeInstanceOf(Date);
      const daysAway = (data.dueDate.getTime() - Date.now()) / DAY;
      expect(daysAway).toBeGreaterThan(13.99);
      expect(daysAway).toBeLessThan(14.01);
    });

    it('refuses to approve a book with no copies left', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: BorrowStatus.PENDING,
        bookId: 1,
        book: { totalCopies: 2 },
        dueDate: null,
      });
      prismaMock.borrowRequest.count.mockResolvedValue(2);

      await expect(
        service.updateStatus(1, { status: BorrowStatus.APPROVED }),
      ).rejects.toThrow(ConflictException);
    });

    it('charges a fine when a book is returned late', async () => {
      // Due 2.5 days ago, so it is 3 started days late: 3 x 10 = 30
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: BorrowStatus.APPROVED,
        bookId: 1,
        book: { totalCopies: 1 },
        dueDate: new Date(Date.now() - 2.5 * DAY),
      });
      prismaMock.borrowRequest.update.mockResolvedValue({});

      await service.updateStatus(1, { status: BorrowStatus.RETURNED });

      const data = prismaMock.borrowRequest.update.mock.calls[0][0].data;
      expect(data.status).toBe(BorrowStatus.RETURNED);
      expect(data.returnedAt).toBeInstanceOf(Date);
      expect(data.fineAmount).toBe(30);
    });

    it('charges no fine when a book is returned on time', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: BorrowStatus.APPROVED,
        bookId: 1,
        book: { totalCopies: 1 },
        dueDate: new Date(Date.now() + 2 * DAY),
      });
      prismaMock.borrowRequest.update.mockResolvedValue({});

      await service.updateStatus(1, { status: BorrowStatus.RETURNED });

      const data = prismaMock.borrowRequest.update.mock.calls[0][0].data;
      expect(data.fineAmount).toBe(0);
    });

    it('rejects an invalid status change', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        id: 1,
        status: BorrowStatus.PENDING,
        bookId: 1,
        book: { totalCopies: 1 },
        dueDate: null,
      });

      // A request cannot be returned before it was approved
      await expect(
        service.updateStatus(1, { status: BorrowStatus.RETURNED }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException for an unknown request', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue(null);

      await expect(
        service.updateStatus(99, { status: BorrowStatus.APPROVED }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
