import { BadRequestException } from '@nestjs/common';
import type { StorageDisk, StoredUpload } from '@nestjs/storage';
import { RestaurantImagesController } from './restaurant-images.controller.js';
import type { RestaurantImagesService } from './restaurant-images.service.js';
import {
  ImageUploadService,
  type ImageUpload,
} from './image-upload.service.js';

describe('RestaurantImagesController.uploadMenu', () => {
  const images = { add: vi.fn() };
  const photos = {
    url: vi.fn((key: string) => `https://photos.example/${key}`),
  };
  const uploads = { store: vi.fn() };
  const controller = new RestaurantImagesController(
    images as unknown as RestaurantImagesService,
    photos as unknown as StorageDisk,
    uploads as unknown as ImageUploadService,
  );

  beforeEach(() => vi.clearAllMocks());

  it('accepts a menu before restaurant creation without adding a gallery image', async () => {
    const file: StoredUpload = {
      fieldname: 'image',
      originalname: 'menu.png',
      encoding: '7bit',
      mimetype: 'image/png',
      contentType: 'image/webp',
      size: 100,
      key: 'menu.webp',
    };
    uploads.store.mockResolvedValue(file);

    expect(await controller.uploadMenu({} as ImageUpload)).toEqual({
      imageUrl: 'https://photos.example/menu.webp',
    });
    expect(images.add).not.toHaveBeenCalled();
  });

  it('rejects requests without an image', async () => {
    uploads.store.mockRejectedValue(new BadRequestException());
    await expect(controller.uploadMenu(undefined)).rejects.toThrow(
      BadRequestException,
    );
    expect(photos.url).not.toHaveBeenCalled();
  });

  it('passes the converted file to gallery persistence', async () => {
    const stored = { key: 'photo.webp', contentType: 'image/webp' };
    uploads.store.mockResolvedValue(stored);
    await controller.upload('restaurant-id', {} as ImageUpload);
    expect(images.add).toHaveBeenCalledWith('restaurant-id', stored);
  });
});
