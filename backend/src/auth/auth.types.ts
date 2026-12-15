import type { Request } from 'express';
import type { Role } from '../generated/prisma/enums.js';

// The logged-in user as the guards and services see it (never includes the password hash).
export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export type AuthRequest = Request & { user?: AuthUser };

// Never send passwordHash back to the client.
export const publicUserFields = { id: true, name: true, email: true, role: true } as const;
