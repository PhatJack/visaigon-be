import { categorySchema } from './categories.schemas.js';

describe('category slug validation', () => {
  it.each([undefined, null, '', '   '])(
    'rejects missing or blank slug %s',
    (slug) => {
      expect(categorySchema.safeParse({ label: 'Phở', slug }).success).toBe(
        false,
      );
    },
  );

  it('accepts a required slug without requiring an image', () => {
    expect(categorySchema.parse({ label: 'Phở', slug: ' pho ' })).toEqual({
      label: 'Phở',
      slug: 'pho',
    });
  });
  it('rejects the removed icon field', () => {
    expect(
      categorySchema.safeParse({ label: 'Phở', slug: 'pho', icon: 'Soup' })
        .success,
    ).toBe(false);
  });
});
