import { drizzle } from 'drizzle-orm/node-postgres';
import { FavouritesRepository } from './favourites.repository.js';

describe('FavouritesRepository.exists', () => {
  it.each([true, false])(
    'returns %s and restricts the lookup to both user and restaurant',
    async (found) => {
      const query = vi.fn().mockResolvedValue({
        rows: found ? [['restaurant-id']] : [],
      });
      const db = drizzle({ client: { query } as never });
      const repository = new FavouritesRepository(db);

      await expect(
        repository.exists('current-user', 'restaurant-id'),
      ).resolves.toBe(found);

      const [config, params] = query.mock.calls[0];
      expect(config.text).toContain('from "restaurant_favourites"');
      expect(config.text).toContain('"restaurant_favourites"."user_id" = $1');
      expect(config.text).toContain(
        '"restaurant_favourites"."restaurant_id" = $2',
      );
      expect(config.text).toContain('limit $3');
      expect(params).toEqual(['current-user', 'restaurant-id', 1]);
    },
  );
});
