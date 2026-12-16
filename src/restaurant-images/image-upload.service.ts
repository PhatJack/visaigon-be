import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { InjectDisk, StorageDisk, type StoredUpload } from '@nestjs/storage';
import sharp from 'sharp';

export interface ImageUpload {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  buffer: Buffer;
}

@Injectable()
export class ImageUploadService {
  constructor(@InjectDisk('photos') private readonly photos: StorageDisk) {}

  async store(
    file: ImageUpload | undefined,
    folder = '',
  ): Promise<StoredUpload> {
    if (!file) {
      throw new BadRequestException('Attach an image using the "image" field');
    }

    let buffer: Buffer;
    try {
      const image = sharp(file.buffer, { limitInputPixels: 40_000_000 });
      const { format } = await image.metadata();
      if (!['jpeg', 'png', 'webp'].includes(format ?? '')) {
        throw new UnsupportedMediaTypeException(
          'Only JPEG, PNG and WebP images are allowed',
        );
      }

      // Decode WebP to validate it, but store its original bytes without re-encoding.
      if (format === 'webp') {
        await image.stats();
        buffer = file.buffer;
      } else {
        buffer = await image.rotate().webp({ quality: 85 }).toBuffer();
      }
    } catch (error) {
      if (error instanceof UnsupportedMediaTypeException) throw error;
      throw new BadRequestException('Invalid or unsupported image');
    }

    const filename = `${randomUUID()}.webp`;
    const key = folder ? `${folder}/${filename}` : filename;
    const result = await this.photos.put(key, buffer, {
      contentType: 'image/webp',
      cacheControl: 'public, max-age=31536000, immutable',
    });

    return {
      fieldname: file.fieldname,
      originalname: file.originalname,
      encoding: file.encoding,
      mimetype: file.mimetype,
      key,
      disk: 'photos',
      size: result.size,
      contentType: 'image/webp',
      etag: result.etag,
    };
  }
}
