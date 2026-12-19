import { BadRequestException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { compare, getRounds, hash } from 'bcrypt';

const rounds = 12;
const bcryptHash = /^\$2[ab]\$\d{2}\$[./A-Za-z0-9]{53}$/;

@Injectable()
export class PasswordHashService {
  constructor(private readonly legacy: PasswordHasher) {}

  async hash(password: string) {
    const normalized = password.normalize('NFKC');
    if (!normalized || Buffer.byteLength(normalized, 'utf8') > 72) {
      throw new BadRequestException('Mật khẩu phải từ 1 đến 72 byte sau khi chuẩn hóa Unicode.');
    }
    return hash(normalized, rounds);
  }

  async verify(password: string, encoded: string | null | undefined) {
    if (encoded?.startsWith('$scrypt$')) {
      // Keep failed checks comparable during the bcrypt/scrypt transition.
      await hash('invalid credentials', rounds);
      return this.legacy.verify(password, encoded);
    }

    const normalized = password.normalize('NFKC');
    if (!encoded || !bcryptHash.test(encoded) || !normalized || Buffer.byteLength(normalized, 'utf8') > 72) {
      await hash('invalid credentials', rounds);
      await this.legacy.verify(password, undefined);
      return false;
    }

    const valid = await compare(normalized, encoded);
    if (!valid) await this.legacy.verify(password, undefined);
    return valid;
  }

  needsRehash(encoded: string, password: string) {
    // ponytail: keep legacy passwords over 72 bytes until a password reset; never truncate them.
    if (Buffer.byteLength(password.normalize('NFKC'), 'utf8') > 72) return false;
    return encoded.startsWith('$scrypt$') || (bcryptHash.test(encoded) && getRounds(encoded) < rounds);
  }
}
