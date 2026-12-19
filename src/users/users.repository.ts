import { InjectDrizzle } from '@nestjs/drizzle';
import { Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import type { AdminUsersQuery, UpdateUserRole } from './users.schemas.js';
import type { Database } from '../db/database.js';
import {
  restaurantFavourites,
  restaurants,
  reviews,
  users,
} from '../db/schema.js';

const publicColumns = {
  id: users.id,
  email: users.email,
  displayName: users.displayName,
  avatarUrl: users.avatarUrl,
  bio: users.bio,
  role: users.role,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

@Injectable()
export class UsersRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async listAdmin({ page, limit, search, role }: AdminUsersQuery) {
    const term = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
    const where = and(
      search
        ? or(ilike(users.displayName, term), ilike(users.email, term))
        : undefined,
      role === 'all' ? undefined : eq(users.role, role),
    );
    const [items, [result]] = await Promise.all([
      this.db
        .select(publicColumns)
        .from(users)
        .where(where)
        .orderBy(desc(users.createdAt), asc(users.id))
        .limit(limit)
        .offset((page - 1) * limit),
      this.db.select({ total: count() }).from(users).where(where),
    ]);
    return { items, total: result?.total ?? 0 };
  }

  async updateRole(id: string, role: UpdateUserRole['role']) {
    const [user] = await this.db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning(publicColumns);
    return user ?? null;
  }

  async findById(id: string) {
    const [user] = await this.db
      .select(publicColumns)
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return user ?? null;
  }

  async findPublicById(id: string) {
    const [user] = await this.db
      .select({
        id: users.id,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        bio: users.bio,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return user ?? null;
  }

  async profileStats(userId: string) {
    const [[favourites], [writtenReviews]] = await Promise.all([
      this.db
        .select({ total: count() })
        .from(restaurantFavourites)
        .innerJoin(
          restaurants,
          eq(restaurantFavourites.restaurantId, restaurants.id),
        )
        .where(
          and(
            eq(restaurantFavourites.userId, userId),
            eq(restaurants.isPublished, true),
          ),
        ),
      this.db
        .select({ total: count() })
        .from(reviews)
        .innerJoin(restaurants, eq(reviews.restaurantId, restaurants.id))
        .where(
          and(eq(reviews.userId, userId), eq(restaurants.isPublished, true)),
        ),
    ]);
    return {
      favouriteCount: favourites?.total ?? 0,
      reviewCount: writtenReviews?.total ?? 0,
    };
  }

  async findCredentials(email: string) {
    const [user] = await this.db
      .select({ ...publicColumns, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return user ?? null;
  }

  async updatePasswordHash(id: string, passwordHash: string, previousHash: string) {
    await this.db.update(users).set({ passwordHash }).where(
      and(eq(users.id, id), eq(users.passwordHash, previousHash)),
    );
  }

  async create(input: {
    email: string;
    passwordHash: string;
    displayName: string;
    avatarUrl: string;
  }) {
    const [user] = await this.db
      .insert(users)
      .values(input)
      .returning(publicColumns);
    return user;
  }

  async updateProfile(
    id: string,
    changes: {
      displayName?: string;
      avatarUrl?: string | null;
      bio?: string | null;
    },
  ) {
    const [user] = await this.db
      .update(users)
      .set({ ...changes, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning(publicColumns);
    return user ?? null;
  }
}
