import { Logger } from '@nestjs/common';
import { performance } from 'node:perf_hooks';

const logger = new Logger('DatabaseQuery');

/** Measures the awaited query, including connection wait and database round trip. */
export async function measureQuery<T>(
  name: string,
  execute: () => PromiseLike<T>,
): Promise<T> {
  const startedAt = performance.now();
  let status: 'success' | 'error' = 'error';
  try {
    const result = await execute();
    status = 'success';
    return result;
  } finally {
    const entry = {
      event: 'database.query',
      query: name,
      durationMs: Number((performance.now() - startedAt).toFixed(2)),
      status,
    };
    if (status === 'success') logger.log(entry);
    else logger.warn(entry);
  }
}
