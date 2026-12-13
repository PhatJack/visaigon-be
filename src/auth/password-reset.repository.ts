import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { refreshTokenFamilies, users } from '../db/schema.js';

const credentials = {
  id: users.id,
  email: users.email,
  passwordHash: users.passwordHash,
};

@Injectable()
export class PasswordResetRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findByEmail(email: string) {
    const [user] = await this.db
      .select(credentials)
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return user ?? null;
  }

  async findById(id: string) {
    const [user] = await this.db
      .select(credentials)
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return user ?? null;
  }

  async replacePassword(
    id: string,
    previousHash: string,
    passwordHash: string,
  ) {
    return this.db.transaction(async (tx) => {
      const now = new Date();
      const [updated] = await tx
        .update(users)
        .set({ passwordHash, updatedAt: now })
        .where(and(eq(users.id, id), eq(users.passwordHash, previousHash)))
        .returning({ id: users.id });
      if (!updated) return false;

      await tx
        .update(refreshTokenFamilies)
        .set({ revokedAt: now })
        .where(
          and(
            eq(refreshTokenFamilies.userId, id),
            isNull(refreshTokenFamilies.revokedAt),
          ),
        );
      return true;
    });
  }
}
