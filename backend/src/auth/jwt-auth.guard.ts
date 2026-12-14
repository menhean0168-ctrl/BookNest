import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { type AuthRequest, publicUserFields } from './auth.types.js';
import { IS_PUBLIC } from './decorators.js';

// Runs on every route (registered as APP_GUARD). 401 = "who are you?"
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    const req = ctx.switchToHttp().getRequest<AuthRequest>();

    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme === 'Bearer' && token) {
      try {
        const { sub } = await this.jwt.verifyAsync<{ sub: number }>(token);
        // Load the user on every request: a deleted user or a changed role takes effect at once.
        const user = await this.prisma.user.findUnique({
          where: { id: sub },
          select: publicUserFields,
        });
        if (user) req.user = user;
      } catch {
        // bad or expired token: treated like no token
      }
    }

    if (!req.user && !isPublic) throw new UnauthorizedException('Login required');
    return true;
  }
}
