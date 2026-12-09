import { BadRequestException } from '@nestjs/common';
import {
  restaurantCatalog,
  restaurantMenuItems,
  restaurants,
} from '../db/schema.js';
import { RestaurantsRepository } from './restaurants.repository.js';
import {
  createRestaurantSchema,
  updateRestaurantSchema,
} from './restaurants.schemas.js';

const tagId = '17cf9d00-8bf5-4a7a-b530-082f465e1441';
const amenityId = '17cf9d00-8bf5-4a7a-b530-082f465e1442';
const input = { name: 'Test', slug: 'test', address: 'Test' };

describe('restaurant creation with catalog items', () => {
  function setup(found: { id: string; type: string }[]) {
    const links = vi.fn().mockResolvedValue(undefined);
    const returning = vi.fn().mockResolvedValue([{ id: 'restaurant-id' }]);
    const insertRestaurant = vi.fn().mockReturnValue({ returning });
    const tx = {
      select: vi.fn().mockReturnValue({
        from: () => ({
          where: () => ({ for: vi.fn().mockResolvedValue(found) }),
        }),
      }),
      insert: vi.fn((table: unknown) => ({
        values: table === restaurants ? insertRestaurant : links,
      })),
    };
    const db = {
      transaction: vi.fn((callback: (transaction: typeof tx) => unknown) =>
        callback(tx),
      ),
    };
    return {
      repository: new RestaurantsRepository(db as never),
      tx,
      links,
      insertRestaurant,
    };
  }

  it('creates the restaurant and both links in one transaction', async () => {
    const { repository, tx, links } = setup([
      { id: tagId, type: 'TAG' },
      { id: amenityId, type: 'AMENITY' },
    ]);
    await expect(
      repository.create({ ...input, tagIds: [tagId], amenityIds: [amenityId] }),
    ).resolves.toEqual({ id: 'restaurant-id' });
    expect(tx.insert).toHaveBeenCalledWith(restaurantCatalog);
    expect(links).toHaveBeenCalledWith([
      { restaurantId: 'restaurant-id', catalogId: tagId },
      { restaurantId: 'restaurant-id', catalogId: amenityId },
    ]);
  });

  it.each([[[]], [[{ id: tagId, type: 'AMENITY' }]]])(
    'rejects missing or incorrect catalog types before insertion',
    async (found) => {
      const { repository, insertRestaurant } = setup(found);
      await expect(
        repository.create({ ...input, tagIds: [tagId] }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(insertRestaurant).not.toHaveBeenCalled();
    },
  );

  it('keeps catalog arrays optional, rejects duplicates, and allows them on updates', () => {
    expect(createRestaurantSchema.safeParse(input).success).toBe(true);
    expect(
      createRestaurantSchema.safeParse({ ...input, tagIds: [tagId, tagId] })
        .success,
    ).toBe(false);
    expect(updateRestaurantSchema.safeParse({ tagIds: [tagId] }).success).toBe(
      true,
    );
    expect(
      updateRestaurantSchema.safeParse({ tagIds: [], amenityIds: [] }).success,
    ).toBe(true);
    expect(
      updateRestaurantSchema.safeParse({ tagIds: [tagId, tagId] }).success,
    ).toBe(false);
    expect(updateRestaurantSchema.safeParse({}).success).toBe(false);
  });

  it('saves menu items under the new restaurant without putting them in restaurant columns', async () => {
    const { repository, tx, links, insertRestaurant } = setup([]);
    await repository.create({
      ...input,
      menuItems: [{ name: 'Phở', price: 0 }],
    });
    expect(insertRestaurant).toHaveBeenCalledWith(input);
    expect(tx.insert).toHaveBeenCalledWith(restaurantMenuItems);
    expect(links).toHaveBeenCalledWith([
      { restaurantId: 'restaurant-id', name: 'Phở', price: 0 },
    ]);
  });
});
