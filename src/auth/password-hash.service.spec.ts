import { PasswordHasher } from '@nestjs/authentication';
import { PasswordHashService } from './password-hash.service.js';
import { newPasswordSchema, signInSchema } from './auth.schemas.js';

describe('PasswordHashService', () => {
  const legacy = new PasswordHasher({ logN: 10 });
  const passwords = new PasswordHashService(legacy);

  it('creates bcrypt hashes and preserves Unicode normalization', async () => {
    const encoded = await passwords.hash('café-password');
    expect(encoded).toMatch(/^\$2b\$12\$/);
    expect(await passwords.verify('café-password'.normalize('NFD'), encoded)).toBe(true);
    expect(await passwords.verify('wrong-password', encoded)).toBe(false);
    expect(passwords.needsRehash(encoded, 'café-password')).toBe(false);
  });

  it('verifies legacy scrypt and only migrates passwords that fit bcrypt', async () => {
    const encoded = await legacy.hash('old-password');
    expect(await passwords.verify('old-password', encoded)).toBe(true);
    expect(await passwords.verify('wrong-password', encoded)).toBe(false);
    expect(passwords.needsRehash(encoded, 'old-password')).toBe(true);
    const longPassword = 'é'.repeat(40);
    const longHash = await legacy.hash(longPassword);
    expect(await passwords.verify(longPassword, longHash)).toBe(true);
    expect(passwords.needsRehash(longHash, longPassword)).toBe(false);
    expect(signInSchema.safeParse({ email: 'user@example.com', password: longPassword }).success).toBe(true);
  });

  it('rejects missing and invalid hashes', async () => {
    for (const encoded of [null, undefined, '', 'invalid-hash']) {
      expect(await passwords.verify('some-password', encoded)).toBe(false);
    }
  });

  it('never truncates passwords at the 72-byte boundary', async () => {
    const password = 'a'.repeat(72);
    const encoded = await passwords.hash(password);
    expect(await passwords.verify(password, encoded)).toBe(true);
    expect(await passwords.verify(`${password}b`, encoded)).toBe(false);
    await expect(passwords.hash(`${password}b`)).rejects.toThrow();
    await expect(passwords.hash('é'.repeat(37))).rejects.toThrow();
    expect(newPasswordSchema.safeParse('é'.repeat(36)).success).toBe(true);
    expect(newPasswordSchema.safeParse('é'.repeat(37)).success).toBe(false);
    expect(newPasswordSchema.safeParse('a'.repeat(7)).success).toBe(false);
    expect(newPasswordSchema.safeParse('Ａ'.repeat(72)).success).toBe(true);
  });
});
