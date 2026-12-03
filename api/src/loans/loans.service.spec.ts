import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoansService } from './loans.service';

describe('LoansService', () => {
  let service: LoansService;

  const prismaMock = {
    borrowRequest: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    book: { findUnique: jest.fn() },
    bookContent: { findUnique: jest.fn(), upsert: jest.fn() },
  };

  beforeEach(() => {
    jest.resetAllMocks();
    service = new LoansService(prismaMock as unknown as PrismaService);
  });

  describe('requestReturn', () => {
    const approved = {
      id: 1,
      userId: 7,
      status: BorrowStatus.APPROVED,
      returnRequestedAt: null,
    };

    it('records the return request for the patron\'s own approved loan', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue(approved);
      prismaMock.borrowRequest.update.mockResolvedValue({});

      await service.requestReturn(7, 1);

      const data = prismaMock.borrowRequest.update.mock.calls[0][0].data;
      expect(data.returnRequestedAt).toBeInstanceOf(Date);
    });

    it('refuses when the loan belongs to someone else', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue(approved);

      await expect(service.requestReturn(99, 1)).rejects.toThrow(
        ForbiddenException,
      );
      expect(prismaMock.borrowRequest.update).not.toHaveBeenCalled();
    });

    it('refuses when the book is not currently borrowed', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        ...approved,
        status: BorrowStatus.PENDING,
      });

      await expect(service.requestReturn(7, 1)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('refuses a second return request', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue({
        ...approved,
        returnRequestedAt: new Date(),
      });

      await expect(service.requestReturn(7, 1)).rejects.toThrow(
        ConflictException,
      );
    });

    it('throws NotFoundException for an unknown request', async () => {
      prismaMock.borrowRequest.findUnique.mockResolvedValue(null);

      await expect(service.requestReturn(7, 99)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('readBook', () => {
    const book = { id: 5, title: 'Pride and Prejudice', author: 'Jane Austen' };

    it('returns the text to a patron with an approved request', async () => {
      prismaMock.book.findUnique.mockResolvedValue(book);
      prismaMock.borrowRequest.findFirst.mockResolvedValue({ id: 1 });
      prismaMock.bookContent.findUnique.mockResolvedValue({ text: 'It is a truth' });

      const result = await service.readBook(7, 5);

      expect(result).toEqual({ ...book, text: 'It is a truth' });
    });

    it('refuses a patron who has no approved request, and never loads the text', async () => {
      prismaMock.book.findUnique.mockResolvedValue(book);
      prismaMock.borrowRequest.findFirst.mockResolvedValue(null);

      await expect(service.readBook(7, 5)).rejects.toThrow(ForbiddenException);
      expect(prismaMock.bookContent.findUnique).not.toHaveBeenCalled();
    });

    it('only looks for an approved request belonging to this patron', async () => {
      prismaMock.book.findUnique.mockResolvedValue(book);
      prismaMock.borrowRequest.findFirst.mockResolvedValue(null);

      await expect(service.readBook(7, 5)).rejects.toThrow(ForbiddenException);

      expect(prismaMock.borrowRequest.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 7, bookId: 5, status: BorrowStatus.APPROVED },
        }),
      );
    });

    it('says so when the book has no stored text', async () => {
      prismaMock.book.findUnique.mockResolvedValue(book);
      prismaMock.borrowRequest.findFirst.mockResolvedValue({ id: 1 });
      prismaMock.bookContent.findUnique.mockResolvedValue(null);

      await expect(service.readBook(7, 5)).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException for an unknown book', async () => {
      prismaMock.book.findUnique.mockResolvedValue(null);

      await expect(service.readBook(7, 99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('saveContent', () => {
    it('saves the text and reports its length', async () => {
      prismaMock.book.findUnique.mockResolvedValue({ id: 5, title: 'A Book' });
      prismaMock.bookContent.upsert.mockResolvedValue({});

      const result = await service.saveContent(5, 'Hello world');

      expect(result).toEqual({ bookId: 5, title: 'A Book', characters: 11 });
      expect(prismaMock.bookContent.upsert).toHaveBeenCalledWith({
        where: { bookId: 5 },
        update: { text: 'Hello world' },
        create: { bookId: 5, text: 'Hello world' },
      });
    });

    it('throws NotFoundException for an unknown book', async () => {
      prismaMock.book.findUnique.mockResolvedValue(null);

      await expect(service.saveContent(99, 'text')).rejects.toThrow(
        NotFoundException,
      );
      expect(prismaMock.bookContent.upsert).not.toHaveBeenCalled();
    });
  });
});
