import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';

// Every error leaves the API in the same shape:
// { statusCode: 404, error: "Not Found", message: ["Book 99 not found"] }
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const { statusCode, message } = this.toHttp(exception);
    res.status(statusCode).json({
      statusCode,
      error: HttpStatus[statusCode]
        ?.toLowerCase()
        .split('_')
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(' '),
      message: Array.isArray(message) ? message : [message],
    });
  }

  private toHttp(e: unknown): { statusCode: number; message: string | string[] } {
    if (e instanceof HttpException) {
      const body = e.getResponse();
      const message =
        typeof body === 'object' && body !== null && 'message' in body
          ? (body.message as string | string[])
          : e.message;
      return { statusCode: e.getStatus(), message };
    }
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      switch (e.code) {
        case 'P2025':
          return { statusCode: 404, message: 'Record not found' };
        case 'P2002':
          return { statusCode: 409, message: 'A record with these values already exists' };
        case 'P2003':
          return { statusCode: 400, message: 'A related record does not exist' };
      }
    }
    this.logger.error(e);
    return { statusCode: 500, message: 'Internal server error' };
  }
}
