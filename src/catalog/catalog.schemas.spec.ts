import { amenitySchema, tagSchema } from './catalog.schemas.js';

describe('Catalog input', () => {
  it('accepts absent and null icons for tags and amenities', () => {
    expect(tagSchema.safeParse({ label: 'Món Việt', icon: null }).success).toBe(true);
    expect(amenitySchema.safeParse({ label: 'Wifi', icon: null }).success).toBe(true);
    expect(amenitySchema.safeParse({ label: 'Wifi' }).success).toBe(true);
  });
  it('rejects invalid icon names', () => {
    expect(amenitySchema.safeParse({ label: 'Wifi', icon: 'Not an icon' }).success).toBe(false);
  });
  it('accepts Lucide component names for tags and amenities', () => {
    expect(tagSchema.safeParse({ label: 'Món Việt', icon: 'Wifi' }).success).toBe(true);
    expect(amenitySchema.safeParse({ label: 'Điều hòa', icon: 'AirVent' }).success).toBe(true);
  });
  it('requires label for tags', () => {
    expect(tagSchema.safeParse({ label: 'Món Việt' }).success).toBe(true);
    expect(tagSchema.safeParse({ name: 'Món Việt' }).success).toBe(false);
  });
});
