import { createPaginatedResponse } from './pagination.utils.js';

describe('createPaginatedResponse', () => {
  it('computes metadata from the total matching record count', () => {
    expect(createPaginatedResponse(['a', 'b'], 2, 12, 25)).toEqual({
      items: ['a', 'b'],
      meta: { page: 2, limit: 12, total: 25, totalPages: 3 },
    });
  });

  it('keeps the requested page when it has no results', () => {
    expect(createPaginatedResponse([], 4, 10, 23)).toEqual({
      items: [],
      meta: { page: 4, limit: 10, total: 23, totalPages: 3 },
    });
  });

  it('returns zero pages when there are no matching records', () => {
    expect(createPaginatedResponse([], 1, 10, 0).meta.totalPages).toBe(0);
  });
});
