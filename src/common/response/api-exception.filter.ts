import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

type ExceptionBody = {
  code?: unknown;
  errorCode?: unknown;
  message?: unknown;
  error?: unknown;
};

const STATUS_CODES: Partial<Record<HttpStatus, string>> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_SERVER_ERROR',
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      const body = this.toExceptionBody(exceptionResponse);
      const code = this.getCode(body.code ?? body.errorCode, statusCode);
      const message = body.message ?? exception.message;
      const error = body.error;

      response.status(statusCode).json({
        statusCode,
        code,
        message,
        ...(typeof error === 'string' ? { error } : {}),
      });
      return;
    }

    this.logger.error(exception);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
      error: 'Internal Server Error',
    });
  }

  private toExceptionBody(value: string | object): ExceptionBody {
    if (typeof value === 'string') return { message: value };
    return value as ExceptionBody;
  }

  private getCode(code: unknown, statusCode: number): string {
    if (typeof code === 'string' && /^[A-Za-z][A-Za-z0-9_]*$/.test(code)) {
      return code;
    }

    return STATUS_CODES[statusCode as HttpStatus] ?? `HTTP_${statusCode}`;
  }
}
