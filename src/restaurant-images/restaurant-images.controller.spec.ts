import { BadRequestException } from '@nestjs/common';
import type { StorageDisk, StoredUpload } from '@nestjs/storage';
import { RestaurantImagesController } from './restaurant-images.controller.js';
import type { RestaurantImagesService } from './restaurant-images.service.js';

describe('RestaurantImagesController.uploadMenu', () => {
  const images = { add: vi.fn() };
  const photos = {
    url: vi.fn((key: string) => `https://photos.example/${key}`),
  };
  const controller = new RestaurantImagesController(
    images as unknown as RestaurantImagesService,
    photos as unknown as StorageDisk,
  );

  beforeEach(() => vi.clearAllMocks());

  it('accepts a menu before restaurant creation without adding a gallery image', () => {
    const file: StoredUpload = {
      fieldname: 'image',
      originalname: 'menu.png',
      encoding: '7bit',
      mimetype: 'image/png',
      contentType: 'image/png',
      size: 100,
      key: 'menu.png',
    };

    expect(controller.uploadMenu(file)).toEqual({
      imageUrl: 'https://photos.example/menu.png',
    });
    expect(images.add).not.toHaveBeenCalled();
  });

  it('rejects requests without an image', () => {
    expect(() => controller.uploadMenu(undefined)).toThrow(BadRequestException);
    expect(photos.url).not.toHaveBeenCalled();
  });
});
