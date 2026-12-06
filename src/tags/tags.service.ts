import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TagsRepository } from './tags.repository.js';

@Injectable()
export class TagsService {
  constructor(private readonly tags: TagsRepository) {}

  list(restaurantId: string) {
    return this.tags.list(restaurantId);
  }

  listAdmin(restaurantId: string) {
    return this.tags.listAdmin(restaurantId);
  }

  async create(restaurantId: string, name: string) {
    if (!(await this.tags.restaurantExists(restaurantId))) {
      throw new NotFoundException('Restaurant not found');
    }
    try {
      return await this.tags.create(restaurantId, name);
    } catch (error) {
      if (this.isUniqueViolation(error))
        throw new ConflictException('Tag already exists for this restaurant');
      throw error;
    }
  }

  async update(id: string, name: string) {
    try {
      const tag = await this.tags.update(id, name);
      if (!tag) throw new NotFoundException('Tag not found');
      return tag;
    } catch (error) {
      if (this.isUniqueViolation(error))
        throw new ConflictException('Tag already exists for this restaurant');
      throw error;
    }
  }

  async delete(id: string) {
    if (!(await this.tags.delete(id)))
      throw new NotFoundException('Tag not found');
  }

  private isUniqueViolation(error: unknown) {
    let current: unknown = error;
    while (current && typeof current === 'object') {
      if ('code' in current && current.code === '23505') return true;
      current = 'cause' in current ? current.cause : undefined;
    }
    return false;
  }
}
