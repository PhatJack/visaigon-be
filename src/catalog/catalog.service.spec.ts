import { ConflictException, NotFoundException } from '@nestjs/common';
import { TagsService } from './catalog.service.js';

describe('Shared catalog service', () => {
  const repository = {
    listTags: vi.fn(),
    createTag: vi.fn(),
    deleteTag: vi.fn(),
    attachTag: vi.fn(),
    detachTag: vi.fn(),
    deleteAmenity: vi.fn(),
  };
  const service = new TagsService(repository as never);
  beforeEach(() => vi.resetAllMocks());
  it('returns pagination metadata', async () => {
    repository.listTags.mockResolvedValue({ items: [], total: 11 });
    await expect(
      service.listTags({ page: 4, limit: 10, search: '' }),
    ).resolves.toEqual({
      items: [],
      meta: { page: 4, limit: 10, total: 11, totalPages: 2 },
    });
  });
  it('rejects deleting a linked item and duplicate links', async () => {
    repository.deleteTag.mockRejectedValue({ cause: { code: '23503' } });
    repository.attachTag.mockRejectedValue({ code: '23505' });
    await expect(service.deleteTag('tag')).rejects.toBeInstanceOf(
      ConflictException,
    );
    await expect(service.attachTag('restaurant', 'tag')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
  it('passes both restaurant and catalog ids on unlink and handles absent rows', async () => {
    repository.detachTag.mockResolvedValue(null);
    await expect(service.detachTag('restaurant', 'tag')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repository.detachTag).toHaveBeenCalledWith('restaurant', 'tag');
  });
  it('rejects deleting an in-use amenity', async () => {
    repository.deleteAmenity.mockRejectedValue({ code: '23503' });
    await expect(service.deleteAmenity('amenity')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
});
