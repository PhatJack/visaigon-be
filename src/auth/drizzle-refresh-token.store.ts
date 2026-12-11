import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { and, eq, isNull, isNotNull } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { refreshTokenFamilies, refreshTokens } from '../db/schema.js';

@Injectable()
export class DrizzleRefreshTokenStore implements RefreshTokenStore {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const [token] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.id, id))
      .limit(1);

    if (!token) return undefined;

    return {
      id: token.id,
      familyId: token.familyId,
      userId: token.userId,
      createdAt: token.createdAt,
      expiresAt: token.expiresAt,
      familyExpiresAt: token.familyExpiresAt,
      ...(token.usedAt && { usedAt: token.usedAt }),
      ...(token.claims && { claims: token.claims }),
    };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .insert(refreshTokenFamilies)
        .values({
          id: record.familyId,
          userId: record.userId,
          expiresAt: record.familyExpiresAt,
        })
        .onConflictDoNothing();

      await tx.insert(refreshTokens).values({
        id: record.id,
        familyId: record.familyId,
        userId: record.userId,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
        familyExpiresAt: record.familyExpiresAt,
        usedAt: record.usedAt,
        claims: record.claims,
      });
    });
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const updated = await this.db
      .update(refreshTokens)
      .set({ usedAt: at })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.usedAt)))
      .returning({ id: refreshTokens.id });

    return updated.length > 0;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(refreshTokenFamilies.id, familyId),
          isNull(refreshTokenFamilies.revokedAt),
        ),
      );
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const [family] = await this.db
      .select({ revokedAt: refreshTokenFamilies.revokedAt })
      .from(refreshTokenFamilies)
      .where(
        and(
          eq(refreshTokenFamilies.id, familyId),
          isNotNull(refreshTokenFamilies.revokedAt),
        ),
      )
      .limit(1);

    return Boolean(family);
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.db
      .update(refreshTokenFamilies)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(refreshTokenFamilies.userId, userId),
          isNull(refreshTokenFamilies.revokedAt),
        ),
      );
  }
}
