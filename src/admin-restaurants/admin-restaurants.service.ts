import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDisk, StorageDisk } from '@nestjs/storage';
import { AdminRestaurantsRepository } from './admin-restaurants.repository.js';

@Injectable()
export class AdminRestaurantsService {
  constructor(private readonly repo: AdminRestaurantsRepository, @InjectDisk('photos') private readonly photos: StorageDisk) {}
  listWards() { return this.repo.listWards(); }
  async tagNames() { return (await this.repo.listTagNames()).map((tag) => tag.name); }
  async listAmenities(id: string) { if (!(await this.repo.restaurantExists(id))) throw new NotFoundException('Restaurant not found'); return this.repo.listAmenities(id); }
  async createAmenity(id: string, input: { icon: string; label: string }) { if (!(await this.repo.restaurantExists(id))) throw new NotFoundException('Restaurant not found'); return this.repo.createAmenity(id, input); }
  async updateAmenity(restaurantId: string, id: string, input: { icon: string; label: string }) { const result = await this.repo.updateAmenity(restaurantId, id, input); if (!result) throw new NotFoundException('Amenity not found'); return result; }
  async deleteAmenity(restaurantId: string, id: string) { if (!(await this.repo.deleteAmenity(restaurantId, id))) throw new NotFoundException('Amenity not found'); return { deleted: true }; }
  async images(id: string) { if (!(await this.repo.restaurantExists(id))) throw new NotFoundException('Restaurant not found'); return this.repo.listImages(id); }
  async cover(restaurantId: string, id: string) { const result = await this.repo.setCover(restaurantId, id); if (!result) throw new NotFoundException('Image not found'); return result; }
  async deleteImage(restaurantId: string, id: string) { const image = await this.repo.findImage(restaurantId, id); if (!image) throw new NotFoundException('Image not found'); if (image.storageKey) await this.photos.delete(image.storageKey); await this.repo.deleteImage(restaurantId, id); return { deleted: true }; }
}
