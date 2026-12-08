import { updateProfileSchema } from './users.schemas.js';

describe('updateProfileSchema', () => {
  it('accepts bio edits and excludes unused handle and location fields', () => {
    expect(updateProfileSchema.parse({ bio: 'Mê phở sáng' })).toEqual({
      bio: 'Mê phở sáng',
    });
    expect(updateProfileSchema.parse({ bio: null })).toEqual({ bio: null });
    expect(updateProfileSchema.safeParse({ handle: 'minhthu.sg' }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ location: 'Quận 3' }).success).toBe(false);
  });
});
