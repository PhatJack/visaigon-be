import { categorySchema, categoryQuerySchema } from './categories.schemas.js';

describe('category slug validation', () => {
  it.each([undefined, null, '', '   '])(
    'rejects missing or blank slug %s',
    (slug) => {
      expect(
        categorySchema.safeParse({ label: 'Phở', slug, type: 'DISH' }).success,
      ).toBe(false);
    },
  );

  it('accepts a required slug without requiring an image', () => {
    expect(
      categorySchema.parse({ label: 'Phở', slug: ' pho ', type: 'DISH' }),
    ).toEqual({
      type: 'DISH',
      label: 'Phở',
      slug: 'pho',
    });
  });
  it('rejects the removed icon field', () => {
    expect(
      categorySchema.safeParse({
        label: 'Phở',
        slug: 'pho',
        type: 'DISH',
        icon: 'Soup',
      }).success,
    ).toBe(false);
  });
});

describe('category types', () => {
  it.each(['DISH', 'VENUE_TYPE', 'SERVICE_STYLE'])(
    'accepts %s for writes and list filters',
    (type) => {
      expect(
        categorySchema.parse({ label: 'Danh mục', slug: 'danh-muc', type })
          .type,
      ).toBe(type);
      expect(categoryQuerySchema.parse({ type }).type).toBe(type);
    },
  );
  it.each([undefined, null, '', 'TAG', 'dish'])(
    'rejects missing or invalid type %s',
    (type) => {
      expect(
        categorySchema.safeParse({ label: 'Phở', slug: 'pho', type }).success,
      ).toBe(false);
    },
  );
  it('allows an unfiltered list and rejects invalid type filters', () => {
    expect(categoryQuerySchema.parse({}).type).toBeUndefined();
    expect(categoryQuerySchema.safeParse({ type: 'TAG' }).success).toBe(false);
  });
});
