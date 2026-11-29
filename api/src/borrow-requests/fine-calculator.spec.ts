import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  const dueDate = new Date('2026-12-10T12:00:00Z');
  const ratePerDay = 10;

  it('returns 0 when the book is returned on time', () => {
    const returnDate = new Date('2026-12-08T09:00:00Z');

    expect(calculateFine(dueDate, returnDate, ratePerDay)).toBe(0);
  });

  it('returns 0 when the book is returned exactly on the due date', () => {
    expect(calculateFine(dueDate, dueDate, ratePerDay)).toBe(0);
  });

  it('charges ratePerDay for each day a book is late', () => {
    // 3 full days after the due date
    const returnDate = new Date('2026-12-13T12:00:00Z');

    expect(calculateFine(dueDate, returnDate, ratePerDay)).toBe(30);
  });

  it('counts any part of a day as a full late day', () => {
    // 1 hour late = 1 day, 25 hours late = 2 days
    const oneHourLate = new Date('2026-12-10T13:00:00Z');
    const twentyFiveHoursLate = new Date('2026-12-11T13:00:00Z');

    expect(calculateFine(dueDate, oneHourLate, ratePerDay)).toBe(10);
    expect(calculateFine(dueDate, twentyFiveHoursLate, ratePerDay)).toBe(20);
  });

  it('throws when the rate is negative', () => {
    const returnDate = new Date('2026-12-13T12:00:00Z');

    expect(() => calculateFine(dueDate, returnDate, -5)).toThrow();
  });

  it('throws when a date is invalid', () => {
    expect(() =>
      calculateFine(dueDate, new Date('not a date'), ratePerDay),
    ).toThrow();
  });
});
