import { paginationQuerySchema } from './pagination.dto.js';

describe('paginationQuerySchema', () => {
  it('uses the shared defaults', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 10 });
  });

  it('coerces query strings to integers', () => {
    expect(paginationQuerySchema.parse({ page: '3', limit: '12' })).toEqual({
      page: 3,
      limit: 12,
    });
  });

  it.each([
    { page: '0' },
    { page: '1.5' },
    { limit: '0' },
    { limit: '101' },
    { limit: '2.5' },
  ])('rejects invalid pagination values: %o', (query) => {
    expect(paginationQuerySchema.safeParse(query).success).toBe(false);
  });
});
