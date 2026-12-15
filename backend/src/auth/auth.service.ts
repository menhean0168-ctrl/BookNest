import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto } from '../users/dto/create-user.dto.js';
import { publicUserFields } from './auth.types.js';
import { LoginDto } from './dto/login.dto.js';

// Verified when the email is unknown, so "no such user" takes as long as "wrong password".
const DUMMY_HASH = await argon2.hash('not-a-real-password');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  // Registration: always a "reader". Admins are created in the seed.
  async register({ name, email, password }: CreateUserDto) {
    const passwordHash = await argon2.hash(password); // argon2id, random salt included
    const user = await this.prisma.user.create({
      data: { name, email, passwordHash },
      select: publicUserFields,
    });
    return { accessToken: await this.jwt.signAsync({ sub: user.id }), user };
  }

  async login({ email, password }: LoginDto) {
    const found = await this.prisma.user.findUnique({
      where: { email },
      select: { ...publicUserFields, passwordHash: true },
    });
    const ok = await argon2.verify(found?.passwordHash ?? DUMMY_HASH, password);
    if (!found || !ok) throw new UnauthorizedException('Wrong email or password');
    const { passwordHash: _hash, ...user } = found;
    return { accessToken: await this.jwt.signAsync({ sub: user.id }), user };
  }
}
