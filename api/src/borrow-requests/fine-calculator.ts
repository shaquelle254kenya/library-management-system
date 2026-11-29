const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Works out the fine for a book returned after its due date.
 *
 * - Returned on time (or early): the fine is 0.
 * - Returned late: every started day late costs ratePerDay.
 *   (1 hour late = 1 day, 25 hours late = 2 days.)
 */
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number,
): number {
  if (Number.isNaN(dueDate.getTime()) || Number.isNaN(returnDate.getTime())) {
    throw new Error('dueDate and returnDate must be valid dates');
  }

  if (ratePerDay < 0) {
    throw new Error('ratePerDay cannot be negative');
  }

  const lateMs = returnDate.getTime() - dueDate.getTime();

  if (lateMs <= 0) {
    return 0;
  }

  const daysLate = Math.ceil(lateMs / MS_PER_DAY);

  return daysLate * ratePerDay;
}
