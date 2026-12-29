import {
  BadRequestException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { StorageDisk } from '@nestjs/storage';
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
    originalname: 'photo.webp',
    encoding: '7bit',
    mimetype: 'image/webp',
  });
  const webp = Buffer.from(
    'UklGRhwAAABXRUJQVlA4TA8AAAAvC8ABAAcQ/Y/+ByKi/wEA',
    'base64',
  );

  beforeEach(() => vi.clearAllMocks());

  it.each([
    webp,
    Buffer.from(
      'UklGRjwAAABXRUJQVlA4IDAAAADQAQCdASoMAAgAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA=',
      'base64',
    ),
    Buffer.from(
      'UklGRmAAAABXRUJQVlA4WAoAAAAQAAAACwAABwAAQUxQSAoAAAABB1DAiAhERP8DVlA4IDAAAADQAQCdASoMAAgAAUAmJaACdLoB+AADsAD+8ut//NgVzXPv9//S4P0uD9Lg/9KQAAA=',
      'base64',
    ),
  ])('stores valid WebP bytes and metadata', async (buffer) => {
    const result = await service.store(file(buffer));
    expect(result.key).toMatch(/^[\da-f-]+\/photo\.webp$/);
    expect(photos.put.mock.calls[0][1]).toBe(buffer);
    expect(photos.put).toHaveBeenCalledWith(result.key, buffer, {
      contentType: 'image/webp',
      cacheControl: 'public, max-age=7776000, immutable',
    });
    expect(result).toMatchObject({
      contentType: 'image/webp',
      size: buffer.length,
    });
  });
  it('preserves upload filenames and isolates files with the same name', async () => {
    const upload = { ...file(webp), originalname: 'Ảnh quán #1.webp' };
    const [stored, duplicate] = await Promise.all([
      service.store(upload, 'categories'),
      service.store(upload, 'categories'),
    ]);
    expect(stored.key).toMatch(/^categories\/[\da-f-]+\/Ảnh quán #1\.webp$/);
    expect(duplicate.key).toMatch(/^categories\/[\da-f-]+\/Ảnh quán #1\.webp$/);
    expect(duplicate.key).not.toBe(stored.key);
    expect(photos.put.mock.calls[0][0]).toBe(stored.key);
  });

  it('writes duplicate names as distinct files directly inside the restaurant folder', async () => {
    const folder = 'restaurants/quan-ngon';
    const [photo, menu] = await Promise.all([
      service.store(file(webp), folder, 'filename'),
      service.store(file(webp), folder, 'filename'),
    ]);
    expect(photo.key).toMatch(
      /^restaurants\/quan-ngon\/[\da-f-]{36}-photo\.webp$/,
    );
    expect(menu.key).toMatch(
      /^restaurants\/quan-ngon\/[\da-f-]{36}-photo\.webp$/,
    );
    expect(photo.key).not.toEqual(menu.key);
  });

  it.each([
    [
      'jpg',
      'image/jpeg',
      '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAACAAIBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAAv/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AT//Z',
    ],
    [
      'png',
      'image/png',
      'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAAAAABX3VL4AAAADklEQVR42mNsYmBiYAAAApwAhgpxcTUAAAAASUVORK5CYII=',
    ],
  ])(
    'stores original %s bytes with the detected content type',
    async (extension, contentType, data) => {
      const buffer = Buffer.from(data, 'base64');
      const result = await service.store({
        ...file(buffer),
        originalname: `photo.${extension}`,
      });
      expect(result.key.endsWith(`.${extension}`)).toBe(true);
      expect(result).toMatchObject({
        mimetype: contentType,
        contentType,
        size: buffer.length,
      });
      expect(photos.put.mock.calls[0][1]).toBe(buffer);
      expect(photos.put).toHaveBeenCalledWith(
        result.key,
        buffer,
        expect.objectContaining({ contentType }),
      );
    },
  );

  it('rejects images exceeding the pixel limit without decoding them', async () => {
    const buffer = Buffer.from(webp);
    buffer.writeUInt32LE(8191 | (8191 << 14), 21);
    await expect(service.store(file(buffer))).rejects.toThrow(
      BadRequestException,
    );
    expect(photos.put).not.toHaveBeenCalled();
  });

  it('rejects unsupported image bytes regardless of declared MIME type', async () => {
    await expect(
      service.store(
        file(
          Buffer.from(
            'R0lGODdhAgACAIEAAIKCggAAAAAAAAAAACwAAAAAAgACAAAIBgABCAQQEAA7',
            'base64',
          ),
        ),
      ),
    ).rejects.toThrow(UnsupportedMediaTypeException);
    expect(photos.put).not.toHaveBeenCalled();
  });

  it('rejects missing or corrupt images before writing', async () => {
    await expect(service.store(undefined)).rejects.toThrow(BadRequestException);
    await expect(service.store(file(webp.subarray(0, -1)))).rejects.toThrow(
      BadRequestException,
    );
    expect(photos.put).not.toHaveBeenCalled();
  });
});
