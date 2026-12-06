import { Reflector } from '@nestjs/core';
import { of, lastValueFrom } from 'rxjs';
import { ResponseEnvelopeInterceptor } from './response-envelope.interceptor.js';

describe('ResponseEnvelopeInterceptor', () => {
  it('wraps successful handler results', async () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(false) };
    const interceptor = new ResponseEnvelopeInterceptor(
      reflector as unknown as Reflector,
    );
    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
    } as never;

    const result = await lastValueFrom(
      interceptor.intercept(context, { handle: () => of({ id: 'item-1' }) }),
    );

    expect(result).toEqual({ success: true, data: { id: 'item-1' } });
  });

  it('leaves explicitly skipped responses unchanged', async () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(true) };
    const interceptor = new ResponseEnvelopeInterceptor(
      reflector as unknown as Reflector,
    );
    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
    } as never;
    const payload = { stream: true };

    const result = await lastValueFrom(
      interceptor.intercept(context, { handle: () => of(payload) }),
    );

    expect(result).toBe(payload);
  });
});
