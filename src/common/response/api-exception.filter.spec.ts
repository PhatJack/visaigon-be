import {
  ArgumentsHost,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiExceptionFilter } from './api-exception.filter.js';

describe('ApiExceptionFilter', () => {
  const createHost = () => {
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    const host = {
      switchToHttp: () => ({ getResponse: () => response }),
    } as unknown as ArgumentsHost;

    return { host, response };
  };

  it('adds a stable generic code and preserves Nest error fields', () => {
    const filter = new ApiExceptionFilter();
    const { host, response } = createHost();

    filter.catch(new NotFoundException('Restaurant not found'), host);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Restaurant not found',
      error: 'Not Found',
    });
  });

  it('preserves a specific application code when provided', () => {
    const filter = new ApiExceptionFilter();
    const { host, response } = createHost();
    const exception = new ConflictException({
      code: 'AUTH_EMAIL_ALREADY_REGISTERED',
      message: 'Email is already registered',
    });

    filter.catch(exception, host);

    expect(response.status).toHaveBeenCalledWith(409);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 409,
      code: 'AUTH_EMAIL_ALREADY_REGISTERED',
      message: 'Email is already registered',
    });
  });

  it('preserves authentication package error codes', () => {
    const filter = new ApiExceptionFilter();
    const { host, response } = createHost();

    filter.catch(
      new UnauthorizedException({
        message: 'Unauthorized',
        error: 'missing_credentials',
        errorCode: 'missing_credentials',
      }),
      host,
    );

    expect(response.json).toHaveBeenCalledWith({
      statusCode: 401,
      code: 'missing_credentials',
      message: 'Unauthorized',
      error: 'missing_credentials',
    });
  });

  it('returns a safe internal error body for unexpected errors', () => {
    const filter = new ApiExceptionFilter();
    const { host, response } = createHost();
    vi.spyOn(filter['logger'], 'error').mockImplementation(() => undefined);

    filter.catch(new Error('database secret'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal server error',
      error: 'Internal Server Error',
    });
  });
});
