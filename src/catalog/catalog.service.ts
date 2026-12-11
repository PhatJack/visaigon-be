import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TagsRepository } from './catalog.repository.js';
import type { CatalogQuery, TagInput, AmenityInput } from './catalog.schemas.js';
@Injectable()
export class TagsService {
  constructor(private readonly repo: TagsRepository) {}
  listRandomTags() {
    return this.repo.listRandomTags();
  }
  async listTags(q: CatalogQuery) {
    const { items, total } = await this.repo.listTags(q);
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
  async listAmenities(q: CatalogQuery) {
    const { items, total } = await this.repo.listAmenities(q);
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
                ? 'CATALOG_IN_USE_OR_INVALID_REFERENCE'
                : 'CATALOG_DUPLICATE',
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
  createTag(data: TagInput) {
    return this.change(() => this.repo.createTag(data));
  }
  updateTag(id: string, data: TagInput) {
    return this.change(() => this.repo.updateTag(id, data));
  }
  deleteTag(id: string) {
    return this.change(() => this.repo.deleteTag(id));
  }
  createAmenity(data: AmenityInput) {
    return this.change(() => this.repo.createAmenity(data));
  }
  updateAmenity(id: string, data: AmenityInput) {
    return this.change(() => this.repo.updateAmenity(id, data));
  }
  deleteAmenity(id: string) {
    return this.change(() => this.repo.deleteAmenity(id));
  }
  tags(id: string, published: boolean) {
    return this.repo.listRestaurantTags(id, published);
  }
  amenities(id: string, published: boolean) {
    return this.repo.listRestaurantAmenities(id, published);
  }
  attachTag(id: string, item: string) {
    return this.change(() => this.repo.attachTag(id, item));
  }
  detachTag(id: string, item: string) {
    return this.change(() => this.repo.detachTag(id, item));
  }
  attachAmenity(id: string, item: string) {
    return this.change(() => this.repo.attachAmenity(id, item));
  }
  detachAmenity(id: string, item: string) {
    return this.change(() => this.repo.detachAmenity(id, item));
  }
}
