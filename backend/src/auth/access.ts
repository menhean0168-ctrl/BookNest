import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from './auth.types.js';

export const isAdmin = (user?: AuthUser) => user?.role === 'admin';

// Ownership checks, called from the services wherever a user reads or changes their own data.
export function assertOwner(user: AuthUser, ownerId: number | null) {
  if (user.id !== ownerId) throw new ForbiddenException('This belongs to another user');
}

export function assertOwnerOrAdmin(user: AuthUser, ownerId: number | null) {
  if (!isAdmin(user)) assertOwner(user, ownerId);
}
