import { restaurantListSchema } from './restaurants.schemas.js';

describe('restaurant search query', () => {
  const first = 'b87c8ff5-02e1-4e66-b8be-d977dd2d2ba4';
  const second = '5c974a6e-f2d4-4d30-bb60-a0a08e736d7d';

  it('retains the original pagination defaults', () => {
    expect(restaurantListSchema.parse({})).toMatchObject({
      page: 1, limit: 10, search: '', amenityIds: [], tagIds: [],
    });
  });

  it('parses and deduplicates catalog filters and coordinates', () => {
    expect(restaurantListSchema.parse({
      page: '2', search: '  phở  ', tagIds: `${first},${first},${second}`,
      amenityIds: first, categoryIds: `${first},${first},${second}`, latitude: '10.77', longitude: '106.7',
    })).toMatchObject({ page: 2, search: 'phở', tagIds: [first, second], amenityIds: [first], categoryIds: [first, second], latitude: 10.77, longitude: 106.7 });
  });

  it('rejects malformed IDs, missing coordinates, and out-of-range coordinates', () => {
    expect(restaurantListSchema.safeParse({ tagIds: 'invalid' }).success).toBe(false);
    expect(restaurantListSchema.safeParse({ categoryIds: 'invalid' }).success).toBe(false);
    expect(restaurantListSchema.safeParse({ latitude: '10' }).success).toBe(false);
    expect(restaurantListSchema.safeParse({ latitude: '91', longitude: '106' }).success).toBe(false);
  });
});
