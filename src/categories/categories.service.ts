import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CategoriesRepository } from './categories.repository.js';
import type { CategoryInput, CategoryQuery } from './categories.schemas.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly repo: CategoriesRepository) {}

  listDishCategories() {
    return this.repo.listDishCategories();
  }
  private async change<T>(task: () => Promise<T | null>) {
    try {
      const row = await task();
      if (!row) throw new NotFoundException('Item not found');
      return row;
    } catch (error) {
      let current: unknown = error;
      while (current && typeof current === 'object') {
        if (
          'code' in current &&
          (current.code === '23505' || current.code === '23503')
        )
          throw new ConflictException({
            code:
              current.code === '23503'
                ? 'CATEGORY_IN_USE_OR_INVALID_REFERENCE'
                : 'CATEGORY_DUPLICATE',
            message:
              current.code === '23503'
                ? 'Item is in use or reference does not exist'
                : 'Item already exists',
          });
        current = 'cause' in current ? current.cause : undefined;
      }
      throw error;
    }
  }
  async listCategories(q: CategoryQuery) {
    const { items, total } = await this.repo.listCategories(q);
    return {
      items,
      meta: {
        page: q.page,
        limit: q.limit,
        total,
        totalPages: Math.ceil(total / q.limit),
      },
    };
  }
  createCategory(data: CategoryInput) {
    return this.change(() => this.repo.createCategory(data));
  }
  updateCategory(id: string, data: CategoryInput) {
    return this.change(() => this.repo.updateCategory(id, data));
  }
  deleteCategory(id: string) {
    return this.change(() => this.repo.deleteCategory(id));
  }
  categories(id: string, published: boolean) {
    return this.repo.listRestaurantCategories(id, published);
  }
  attachCategory(id: string, item: string) {
    return this.change(() => this.repo.attachCategory(id, item));
  }
  detachCategory(id: string, item: string) {
    return this.change(() => this.repo.detachCategory(id, item));
  }
}
