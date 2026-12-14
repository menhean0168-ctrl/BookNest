import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../generated/prisma/enums.js';
import type { AuthRequest } from './auth.types.js';
import { ROLES_KEY } from './decorators.js';

// Runs after JwtAuthGuard. 403 = "I know who you are, and you may not do this."
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!roles) return true;
    const user = ctx.switchToHttp().getRequest<AuthRequest>().user;
    if (!user || !roles.includes(user.role)) throw new ForbiddenException('Not allowed for your role');
    return true;
  }
}
