import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { StorageDisk, StoredUpload } from '@nestjs/storage';
import { RestaurantImagesController } from './restaurant-images.controller.js';
import type { RestaurantImagesService } from './restaurant-images.service.js';
import {
  ImageUploadService,
  type ImageUpload,
} from './image-upload.service.js';

describe('RestaurantImagesController uploads', () => {
  const folder = 'restaurants/quan-ngon';
  const images = { add: vi.fn(), uploadFolder: vi.fn() };
  const photos = {
    url: vi.fn((key: string) => `https://photos.example/${key}`),
  };
  const uploads = { store: vi.fn() };
  const controller = new RestaurantImagesController(
    images as unknown as RestaurantImagesService,
    photos as unknown as StorageDisk,
    uploads as unknown as ImageUploadService,
  );

  beforeEach(() => {
    vi.resetAllMocks();
    images.uploadFolder.mockResolvedValue(folder);
  });

  it('uploads the menu under the restaurant slug without adding a gallery image', async () => {
    const upload = {} as ImageUpload;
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

    expect(await controller.uploadMenu('restaurant-id', upload)).toEqual({
      imageUrl: 'https://photos.example/menu.webp',
    });
    expect(images.uploadFolder).toHaveBeenCalledWith('restaurant-id');
    expect(uploads.store).toHaveBeenCalledWith(upload, folder, 'filename');
    expect(images.add).not.toHaveBeenCalled();
  });

  it('rejects requests without an image', async () => {
    uploads.store.mockRejectedValue(new BadRequestException());
    await expect(
      controller.uploadMenu('restaurant-id', undefined),
    ).rejects.toThrow(BadRequestException);
    expect(photos.url).not.toHaveBeenCalled();
  });

  it('persists a gallery image uploaded under the same restaurant slug', async () => {
    const upload = {} as ImageUpload;
    const stored = { key: 'photo.webp', contentType: 'image/webp' };
    uploads.store.mockResolvedValue(stored);
    await controller.upload('restaurant-id', upload);
    expect(images.uploadFolder).toHaveBeenCalledWith('restaurant-id');
    expect(uploads.store).toHaveBeenCalledWith(upload, folder, 'filename');
    expect(images.add).toHaveBeenCalledWith('restaurant-id', stored);
  });

  it('does not write files for a missing restaurant', async () => {
    images.uploadFolder.mockRejectedValue(new NotFoundException());
    await expect(
      controller.uploadMenu('missing', {} as ImageUpload),
    ).rejects.toThrow(NotFoundException);
    await expect(
      controller.upload('missing', {} as ImageUpload),
    ).rejects.toThrow(NotFoundException);
    expect(uploads.store).not.toHaveBeenCalled();
  });
});
