import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: { getAllAndOverride: jest.Mock };

  // A fake request context carrying the given user
  function contextWithUser(user?: { id: number; role: string }) {
    return {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('lets anyone through when the route has no @Roles()', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(contextWithUser({ id: 1, role: 'PATRON' }))).toBe(
      true,
    );
  });

  it('lets a librarian through a librarian-only route', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);

    expect(
      guard.canActivate(contextWithUser({ id: 1, role: 'LIBRARIAN' })),
    ).toBe(true);
  });

  it('blocks a patron from a librarian-only route', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);

    expect(() =>
      guard.canActivate(contextWithUser({ id: 2, role: 'PATRON' })),
    ).toThrow(ForbiddenException);
  });

  it('blocks a request with no user at all', () => {
    reflector.getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);

    expect(() => guard.canActivate(contextWithUser(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
