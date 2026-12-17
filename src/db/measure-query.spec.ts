import { Logger } from '@nestjs/common';
import { performance } from 'node:perf_hooks';
import { measureQuery } from './measure-query.js';

describe('measureQuery', () => {
  afterEach(() => vi.restoreAllMocks());

  it('runs once, preserves the result and logs elapsed milliseconds', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    vi.spyOn(performance, 'now')
      .mockReturnValueOnce(10)
      .mockReturnValueOnce(22.346);
    const result = [{ id: 'row' }];
    const execute = vi.fn().mockResolvedValue(result);
    expect(await measureQuery('test.select', execute)).toBe(result);
    expect(execute).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith({
      event: 'database.query',
      query: 'test.select',
      durationMs: 12.35,
      status: 'success',
    });
  });

  it('logs a failed query and rethrows the original error', async () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    vi.spyOn(performance, 'now')
      .mockReturnValueOnce(10)
      .mockReturnValueOnce(15);
    const error = new Error('Query failed');
    await expect(
      measureQuery('test.failure', () => Promise.reject(error)),
    ).rejects.toBe(error);
    expect(warn).toHaveBeenCalledWith({
      event: 'database.query',
      query: 'test.failure',
      durationMs: 5,
      status: 'error',
    });
  });

  it('also logs synchronous query creation failures', async () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    const error = new Error('Invalid query');
    await expect(
      measureQuery('test.creation', () => {
        throw error;
      }),
    ).rejects.toBe(error);
    expect(warn).toHaveBeenCalledWith(
      expect.objectContaining({ query: 'test.creation', status: 'error' }),
    );
  });
});
