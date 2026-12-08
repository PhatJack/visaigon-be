import { ConfigService } from '@nestjs/config';
import {
  LocalDisk,
  S3Disk,
  type StorageModuleOptions,
} from '@nestjs/storage';

export function createStorageOptions(
  config: ConfigService,
): StorageModuleOptions {
  const driver = config.get<string>('STORAGE_DRIVER', 'r2');

  if (driver === 'r2') {
    const environment = config.get<string>('NODE_ENV', 'development');
    const prefix =
      environment === 'production' ? 'visaigon-prod/' : 'visaigon-local/';
    const publicUrl = config.getOrThrow<string>('R2_PUBLIC_URL').replace(/\/+$/, '');
    const publicPrefix = prefix.slice(0, -1);

    return {
      default: 'photos',
      disks: {
        photos: new S3Disk({
          endpoint: config.getOrThrow<string>('R2_ENDPOINT'),
          region: 'auto',
          bucket: config.getOrThrow<string>('R2_BUCKET'),
          publicUrl: publicUrl.endsWith(`/${publicPrefix}`)
            ? publicUrl
            : `${publicUrl}/${publicPrefix}`,
          prefix,
          credentials: {
            accessKeyId: config.getOrThrow<string>('R2_ACCESS_KEY_ID'),
            secretAccessKey: config.getOrThrow<string>('R2_SECRET_ACCESS_KEY'),
          },
        }),
      },
    };
  }

  if (driver !== 'local') {
    throw new Error(`Unsupported STORAGE_DRIVER: ${driver}`);
  }

  const appUrl = config.get<string>('APP_URL', 'http://localhost:3000');
  const root = config.get<string>('STORAGE_ROOT', 'storage/photos');

  return {
    default: 'photos',
    disks: {
      photos: new LocalDisk({
        root,
        publicUrl: `${appUrl}/photos`,
      }),
    },
  };
}
