import { NotFoundException } from '@nestjs/common';
import type { StorageDisk } from '@nestjs/storage';
import { RestaurantImagesService } from './restaurant-images.service.js';
import type { RestaurantImagesRepository } from './restaurant-images.repository.js';

describe('RestaurantImagesService.list', () => {
  const repository = {
    publishedRestaurantExists: vi.fn(),
    listPublished: vi.fn(),
  };
  const service = new RestaurantImagesService(
    repository as unknown as RestaurantImagesRepository,
    {} as StorageDisk,
  );

  beforeEach(() => vi.resetAllMocks());

  it('returns the images of a published restaurant', async () => {
    const images = [{ id: 'image-1' }];
    repository.publishedRestaurantExists.mockResolvedValue(true);
    repository.listPublished.mockResolvedValue(images);
    await expect(service.list('restaurant-1')).resolves.toEqual(images);
    expect(repository.listPublished).toHaveBeenCalledWith('restaurant-1');
  });

  it('does not expose images for unpublished or missing restaurants', async () => {
    repository.publishedRestaurantExists.mockResolvedValue(false);
    await expect(service.list('restaurant-1')).rejects.toThrow(NotFoundException);
    expect(repository.listPublished).not.toHaveBeenCalled();
  });
});
