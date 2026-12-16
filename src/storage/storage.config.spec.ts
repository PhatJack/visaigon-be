import { ConfigService } from '@nestjs/config';
import { createStorageOptions } from './storage.config.js';

describe('R2 public URLs', () => {
  const config = {
    STORAGE_DRIVER: 'r2',
    R2_ENDPOINT: 'https://example.r2.cloudflarestorage.com',
    R2_BUCKET: 'photos',
    R2_PUBLIC_URL: 'https://images.example.com/',
    R2_ACCESS_KEY_ID: 'test-key',
    R2_SECRET_ACCESS_KEY: 'test-secret',
  };

  it.each([
    ['development', 'visaigon-local'],
    ['production', 'visaigon-prod'],
  ])('includes the R2 folder for %s', (environment, prefix) => {
    const options = createStorageOptions(
      new ConfigService({ ...config, NODE_ENV: environment }),
    );
    expect(options.disks?.photos.url('photo.webp')).toBe(
      `https://images.example.com/${prefix}/photo.webp`,
    );
    expect(options.disks?.photos.url('categories/photo.webp')).toBe(
      `https://images.example.com/${prefix}/categories/photo.webp`,
    );
  });

  it('does not repeat a matching folder already present in the public URL', () => {
    const options = createStorageOptions(
      new ConfigService({
        ...config,
        NODE_ENV: 'development',
        R2_PUBLIC_URL: 'https://images.example.com/visaigon-local/',
      }),
    );
    expect(options.disks?.photos.url('photo.webp')).toBe(
      'https://images.example.com/visaigon-local/photo.webp',
    );
  });
});
