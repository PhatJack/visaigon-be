import { BadRequestException } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { PgDialect } from 'drizzle-orm/pg-core';
import {
  categories,
  restaurantCategories,
  restaurantCatalog,
  restaurantMenuItems,
  restaurants,
} from '../db/schema.js';
import { RestaurantsRepository } from './restaurants.repository.js';

const restaurantId = '17cf9d00-8bf5-4a7a-b530-082f465e1440';
const tagId = '17cf9d00-8bf5-4a7a-b530-082f465e1441';
const amenityId = '17cf9d00-8bf5-4a7a-b530-082f465e1442';

function setup(
  found = [
    { id: tagId, type: 'TAG' },
    { id: amenityId, type: 'AMENITY' },
  ],
  exists = true,
  categoryFound: { id: string }[] = [],
) {
  const values = vi.fn().mockResolvedValue(undefined);
  const deleteWhere = vi.fn().mockResolvedValue(undefined);
  const set = vi.fn().mockReturnValue({
    where: () => ({
      returning: async () => (exists ? [{ id: restaurantId }] : []),
    }),
  });
  const mockDb = drizzle.mock();
  const tx = {
    update: vi.fn().mockReturnValue({ set }),
    select: vi.fn((fields: Parameters<typeof mockDb.select>[0]) => ({
      from: (
        table: Parameters<ReturnType<typeof mockDb.select>['from']>[0],
      ) => {
        const builder = mockDb.select(fields).from(table);
        builder.for = vi.fn().mockResolvedValue(table === categories ? categoryFound : found) as never;
        return builder;
      },
    })),
    delete: vi.fn().mockReturnValue({ where: deleteWhere }),
    insert: vi.fn().mockReturnValue({ values }),
  };
  const db = {
    transaction: vi.fn((callback: (transaction: typeof tx) => unknown) =>
      callback(tx),
    ),
  };
  return {
    repository: new RestaurantsRepository(db as never),
    db,
    tx,
    set,
    values,
    deleteWhere,
  };
}

describe('restaurant updates with catalog items', () => {
  it('updates restaurant fields and replaces both catalog types in one transaction', async () => {
    const { repository, db, tx, set, values, deleteWhere } = setup();
    await expect(
      repository.update(restaurantId, {
        name: 'Updated',
        tagIds: [tagId],
        amenityIds: [amenityId],
      }),
    ).resolves.toEqual({ id: restaurantId });
    expect(db.transaction).toHaveBeenCalledOnce();
    expect(tx.update).toHaveBeenCalledWith(restaurants);
    expect(set).toHaveBeenCalledWith({
      name: 'Updated',
      updatedAt: expect.any(Date),
    });
    expect(tx.delete).toHaveBeenCalledWith(restaurantCatalog);
    const deletion = new PgDialect().sqlToQuery(deleteWhere.mock.calls[0][0]);
    expect(deletion.params).toEqual([restaurantId, 'TAG', 'AMENITY']);
    expect(values).toHaveBeenCalledWith([
      { restaurantId, catalogId: tagId },
      { restaurantId, catalogId: amenityId },
    ]);
  });

  it('clears only tags when an empty tag array is supplied', async () => {
    const { repository, tx, deleteWhere } = setup();
    await repository.update(restaurantId, { tagIds: [] });
    expect(
      new PgDialect().sqlToQuery(deleteWhere.mock.calls[0][0]).params,
    ).toEqual([restaurantId, 'TAG']);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('preserves catalog links when arrays are omitted', async () => {
    const { repository, tx } = setup();
    await repository.update(restaurantId, { name: 'Updated' });
    expect(tx.select).not.toHaveBeenCalled();
    expect(tx.delete).not.toHaveBeenCalled();
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it.each([{ found: [] }, { found: [{ id: tagId, type: 'AMENITY' }] }])(
    'rejects missing or incorrect catalog IDs inside the transaction',
    async ({ found }) => {
      const { repository, tx } = setup(found);
      await expect(
        repository.update(restaurantId, { tagIds: [tagId] }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(tx.delete).not.toHaveBeenCalled();
      expect(tx.insert).not.toHaveBeenCalled();
    },
  );

  it('returns null without changing catalog links for a missing restaurant', async () => {
    const { repository, tx } = setup([], false);
    await expect(
      repository.update(restaurantId, { tagIds: [tagId] }),
    ).resolves.toBeNull();
    expect(tx.select).not.toHaveBeenCalled();
    expect(tx.delete).not.toHaveBeenCalled();
  });

  it('replaces menu items only for the specified restaurant', async () => {
    const { repository, tx, set, values, deleteWhere } = setup();
    await repository.update(restaurantId, {
      menuItems: [{ name: 'Bún', description: null, price: null }],
    });
    expect(set).toHaveBeenCalledWith({ updatedAt: expect.any(Date) });
    expect(tx.delete).toHaveBeenCalledWith(restaurantMenuItems);
    expect(
      new PgDialect().sqlToQuery(deleteWhere.mock.calls[0][0]).params,
    ).toEqual([restaurantId]);
    expect(tx.insert).toHaveBeenCalledWith(restaurantMenuItems);
    expect(values).toHaveBeenCalledWith([
      { restaurantId, name: 'Bún', description: null, price: null },
    ]);
  });

  it('clears the menu with [] without changing catalog assignments', async () => {
    const { repository, tx } = setup();
    await repository.update(restaurantId, { menuItems: [] });
    expect(tx.delete).toHaveBeenCalledExactlyOnceWith(restaurantMenuItems);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('does not touch menu items for a missing restaurant', async () => {
    const { repository, tx } = setup([], false);
    expect(await repository.update(restaurantId, { menuItems: [] })).toBeNull();
    expect(tx.delete).not.toHaveBeenCalled();
    expect(tx.insert).not.toHaveBeenCalled();
  });
  it('replaces categories independently of tags and amenities in the same transaction', async () => {
    const { repository, db, tx, set, values, deleteWhere } = setup([], true, [{ id: tagId }]);
    await repository.update(restaurantId, { categoryIds: [tagId] });
    expect(db.transaction).toHaveBeenCalledOnce();
    expect(set).toHaveBeenCalledWith({ updatedAt: expect.any(Date) });
    expect(tx.delete).toHaveBeenCalledExactlyOnceWith(restaurantCategories);
    expect(new PgDialect().sqlToQuery(deleteWhere.mock.calls[0][0]).params).toEqual([restaurantId]);
    expect(tx.insert).toHaveBeenCalledExactlyOnceWith(restaurantCategories);
    expect(values).toHaveBeenCalledWith([{ restaurantId, categoryId: tagId }]);
  });

  it('clears categories with [] without modifying the shared catalog', async () => {
    const { repository, tx } = setup();
    await repository.update(restaurantId, { categoryIds: [] });
    expect(tx.delete).toHaveBeenCalledExactlyOnceWith(restaurantCategories);
    expect(tx.insert).not.toHaveBeenCalled();
  });

  it('rejects a missing category before replacing links', async () => {
    const { repository, tx } = setup();
    await expect(repository.update(restaurantId, { categoryIds: [tagId] })).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.delete).not.toHaveBeenCalled();
    expect(tx.insert).not.toHaveBeenCalled();
  });
});
