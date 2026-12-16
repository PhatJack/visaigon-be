import {
  BadRequestException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { StorageDisk } from '@nestjs/storage';
import sharp from 'sharp';
import {
  ImageUploadService,
  type ImageUpload,
} from './image-upload.service.js';

describe('ImageUploadService', () => {
  const photos = {
    put: vi.fn(async (key: string, buffer: Buffer) => ({
      key,
      size: buffer.length,
    })),
  };
  const service = new ImageUploadService(photos as unknown as StorageDisk);
  const file = (buffer: Buffer): ImageUpload => ({
    buffer,
    fieldname: 'image',
    originalname: 'untrusted.jpg',
    encoding: '7bit',
    mimetype: 'image/jpeg',
  });
  const image = () =>
    sharp({
      create: { width: 12, height: 8, channels: 4, background: '#ff000080' },
    });

  beforeEach(() => vi.clearAllMocks());

  it.each(['jpeg', 'png'] as const)(
    'stores actual %s bytes as WebP with matching metadata',
    async (format) => {
      const result = await service.store(
        file(await image().toFormat(format).toBuffer()),
      );
      const [key, buffer, options] = photos.put.mock.calls[0] as unknown as [
        string,
        Buffer,
        object,
      ];
      expect(key).toMatch(/^[\da-f-]+\.webp$/);
      expect(await sharp(buffer).metadata()).toMatchObject({
        format: 'webp',
        width: 12,
        height: 8,
      });
      expect(options).toMatchObject({
        contentType: 'image/webp',
        cacheControl: 'public, max-age=31536000, immutable',
      });
      expect(result).toMatchObject({
        key,
        contentType: 'image/webp',
        size: buffer.length,
      });
    },
  );

  it('preserves existing WebP bytes', async () => {
    const buffer = await image().webp().toBuffer();
    await service.store(file(buffer));
    expect(photos.put.mock.calls[0][1]).toBe(buffer);
  });
  it('stores category images under the categories folder', async () => {
    const buffer = await image().png().toBuffer();
    const stored = await service.store(file(buffer), 'categories');
    expect(stored.key).toMatch(/^categories\/[\da-f-]+\.webp$/);
    expect(photos.put.mock.calls[0][0]).toBe(stored.key);
    expect((await sharp(photos.put.mock.calls[0][1]).metadata()).format).toBe(
      'webp',
    );
  });

  it('auto-orients JPEG images before conversion', async () => {
    const buffer = await image()
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();
    await service.store(file(buffer));
    expect(await sharp(photos.put.mock.calls[0][1]).metadata()).toMatchObject({
      width: 8,
      height: 12,
    });
  });

  it('rejects unsupported image bytes regardless of declared MIME type', async () => {
    await expect(
      service.store(file(await image().gif().toBuffer())),
    ).rejects.toThrow(UnsupportedMediaTypeException);
    expect(photos.put).not.toHaveBeenCalled();
  });

  it('rejects missing or corrupt images before writing', async () => {
    await expect(service.store(undefined)).rejects.toThrow(BadRequestException);
    await expect(
      service.store(file(Buffer.from('not an image'))),
    ).rejects.toThrow(BadRequestException);
    expect(photos.put).not.toHaveBeenCalled();
  });
});
