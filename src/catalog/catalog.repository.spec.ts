import { TagsRepository } from './catalog.repository.js';

describe('Catalog linking', () => {
  it('rejects attaching a catalog item of the wrong type without inserting', async () => {
    const query = { from: vi.fn(), where: vi.fn(), limit: vi.fn() };
    query.from.mockReturnValue(query); query.where.mockReturnValue(query); query.limit.mockResolvedValue([]);
    const db = { select: vi.fn().mockReturnValue(query), insert: vi.fn() };
    const repository = new TagsRepository(db as never);
    await expect(repository.attachTag('restaurant', 'amenity')).resolves.toBeNull();
    expect(db.insert).not.toHaveBeenCalled();
  });
});
