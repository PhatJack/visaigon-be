import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq } from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { userIdentities, users } from '../db/schema.js';

export class GoogleEmailConflictError extends ConflictException {
  constructor() {
    super('Sign in with your existing password; this email is already registered');
  }
}

export interface GoogleAccount {
  subject: string;
  email: string;
  displayName: string;
}

@Injectable()
export class GoogleIdentitiesRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async resolveUser(account: GoogleAccount): Promise<string> {
    return this.db.transaction(async (tx) => {
      const identityWhere = and(
        eq(userIdentities.provider, 'google'),
        eq(userIdentities.providerUserId, account.subject),
      );
      const findIdentity = async () => {
        const [identity] = await tx.select({ userId: userIdentities.userId })
          .from(userIdentities).where(identityWhere).limit(1);
        return identity;
      };
      const linked = await findIdentity();
      if (linked) return linked.userId;

      const [user] = await tx.insert(users).values({
        email: account.email,
        displayName: account.displayName,
        avatarUrl: 'https://pub-0c6b55d55ad44a84b7b68a69d41e6896.r2.dev/default_avatar.png',
      }).onConflictDoNothing({ target: users.email }).returning({ id: users.id });

      if (!user) {
        // A simultaneous callback may have just created this same identity.
        const concurrent = await findIdentity();
        if (concurrent) return concurrent.userId;
        // Local password accounts have no verified-email/linking flow yet.
        throw new GoogleEmailConflictError();
      }

      await tx.insert(userIdentities).values({
        userId: user.id,
        provider: 'google',
        providerUserId: account.subject,
      });
      return user.id;
    });
  }
}
