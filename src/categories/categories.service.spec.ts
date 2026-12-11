import { ConflictException, NotFoundException } from '@nestjs/common';
import { CategoriesService } from './categories.service.js';

describe('CategoriesService', () => {
  it.each(['23503', '23505'])(
    'maps database conflict %s without deleting linked categories',
    async (code) => {
      const repo = {
        deleteCategory: vi.fn().mockRejectedValue({ cause: { code } }),
      };
      const service = new CategoriesService(repo as never);
      await expect(service.deleteCategory('category')).rejects.toBeInstanceOf(
        ConflictException,
      );
    },
  );
  it('returns 404 for an absent category', async () => {
    const repo = { updateCategory: vi.fn().mockResolvedValue(null) };
    const service = new CategoriesService(repo as never);
    await expect(
      service.updateCategory('missing', { label: 'Phở' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
