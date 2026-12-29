import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { InjectDisk, StorageDisk, type StoredUpload } from '@nestjs/storage';
import { imageSize } from 'image-size';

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
    uploadIdPlacement: 'directory' | 'filename' = 'directory',
  ): Promise<StoredUpload> {
    if (!file) {
      throw new BadRequestException('Attach an image using the "image" field');
    }

    const { buffer, originalname: filename } = file;
    if (
      !filename.trim() ||
      /[<>:"/\\|?*]|\p{Cc}/u.test(filename) ||
      /[. ]$/.test(filename) ||
      Buffer.byteLength(filename, 'utf8') > 255
    ) {
      throw new BadRequestException('Invalid image filename');
    }
    // ponytail: Read image headers and dimensions without decoding pixels.
    let info: ReturnType<typeof imageSize>;
    try {
      info = imageSize(buffer);
    } catch {
      throw new BadRequestException('Invalid image');
    }

    const { type, width, height } = info;
    if (type !== 'jpg' && type !== 'png' && type !== 'webp') {
      throw new UnsupportedMediaTypeException(
        'Only JPEG, PNG and WebP images are allowed',
      );
    }
    if (
      width <= 0 ||
      height <= 0 ||
      width * height > 40_000_000 ||
      (type === 'webp' && buffer.readUInt32LE(4) + 8 !== buffer.length)
    ) {
      throw new BadRequestException(
        'Invalid image or image exceeds 40 megapixels',
      );
    }

    const contentType = type === 'jpg' ? 'image/jpeg' : `image/${type}`;
    const uploadId = randomUUID();
    const prefixedFilename = `${uploadId}-${filename}`;
    // ponytail: Use the detected extension when prefixing would exceed a local filename limit.
    const destination =
      uploadIdPlacement === 'directory'
        ? `${uploadId}/${filename}`
        : Buffer.byteLength(prefixedFilename, 'utf8') <= 255
          ? prefixedFilename
          : `${uploadId}.${type}`;
    const key = [folder, destination].filter(Boolean).join('/');
    const result = await this.photos.put(key, buffer, {
      contentType,
      cacheControl: 'public, max-age=7776000, immutable',
    });

    return {
      fieldname: file.fieldname,
      originalname: file.originalname,
      encoding: file.encoding,
      mimetype: contentType,
      key,
      disk: 'photos',
      size: result.size,
      contentType,
      etag: result.etag,
    };
  }
}
