import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, count, eq, ilike, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { catalog, restaurantCatalog, restaurants } from '../db/schema.js';
import type {
  CatalogQuery,
  TagInput,
  AmenityInput,
} from './catalog.schemas.js';

type CatalogType = 'TAG' | 'AMENITY';
@Injectable()
export class TagsRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}
  listRandomTags() {
    return this.db
      .select({ id: catalog.id, label: catalog.label, icon: catalog.icon })
      .from(catalog)
      .where(eq(catalog.type, 'TAG'))
      .orderBy(sql`random()`)
      .limit(6);
  }
  private async list(type: CatalogType, { page, limit, search }: CatalogQuery) {
    const where = and(
      eq(catalog.type, type),
      search
        ? ilike(catalog.label, `%${search.replace(/[\\%_]/g, '\\$&')}%`)
        : undefined,
    );
    const [items, [result]] = await Promise.all([
      this.db
        .select({
          id: catalog.id,
          label: catalog.label,
          icon: catalog.icon,
          createdAt: catalog.createdAt,
          updatedAt: catalog.updatedAt,
          restaurantCount: sql<number>`(select count(*)::int from ${restaurantCatalog} where ${restaurantCatalog.catalogId} = ${catalog.id})`,
        })
        .from(catalog)
        .where(where)
        .orderBy(asc(catalog.label), asc(catalog.id))
        .limit(limit)
        .offset((page - 1) * limit),
      this.db.select({ total: count() }).from(catalog).where(where),
    ]);
    return { items, total: result?.total ?? 0 };
  }
  listTags(query: CatalogQuery) {
    return this.list('TAG', query);
  }
  listAmenities(query: CatalogQuery) {
    return this.list('AMENITY', query);
  }
  async createTag(data: TagInput) {
    const [row] = await this.db
      .insert(catalog)
      .values({ type: 'TAG', label: data.label, icon: data.icon ?? null })
      .returning();
    return row;
  }
  async updateTag(id: string, data: TagInput) {
    const [row] = await this.db
      .update(catalog)
      .set({
        label: data.label,
        ...(data.icon !== undefined ? { icon: data.icon } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(catalog.id, id), eq(catalog.type, 'TAG')))
      .returning();
    return row ?? null;
  }
  async deleteTag(id: string) {
    return this.remove(id, 'TAG');
  }
  async createAmenity(data: AmenityInput) {
    const [row] = await this.db
      .insert(catalog)
      .values({ type: 'AMENITY', ...data })
      .returning();
    return row;
  }
  async updateAmenity(id: string, data: AmenityInput) {
    const [row] = await this.db
      .update(catalog)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(catalog.id, id), eq(catalog.type, 'AMENITY')))
      .returning();
    return row ?? null;
  }
  async deleteAmenity(id: string) {
    return this.remove(id, 'AMENITY');
  }
  private async remove(id: string, type: CatalogType) {
    const [row] = await this.db
      .delete(catalog)
      .where(and(eq(catalog.id, id), eq(catalog.type, type)))
      .returning();
    return row ?? null;
  }
  listRestaurantTags(id: string, published: boolean) {
    return this.db
      .select({
        id: catalog.id,
        restaurantId: restaurantCatalog.restaurantId,
        label: catalog.label,
        icon: catalog.icon,
      })
      .from(restaurantCatalog)
      .innerJoin(catalog, eq(catalog.id, restaurantCatalog.catalogId))
      .innerJoin(
        restaurants,
        eq(restaurants.id, restaurantCatalog.restaurantId),
      )
      .where(
        and(
          eq(restaurantCatalog.restaurantId, id),
          eq(catalog.type, 'TAG'),
          published ? eq(restaurants.isPublished, true) : undefined,
        ),
      )
      .orderBy(asc(catalog.label));
  }
  listRestaurantAmenities(id: string, published: boolean) {
    return this.db
      .select({
        id: catalog.id,
        restaurantId: restaurantCatalog.restaurantId,
        label: catalog.label,
        icon: catalog.icon,
      })
      .from(restaurantCatalog)
      .innerJoin(catalog, eq(catalog.id, restaurantCatalog.catalogId))
      .innerJoin(
        restaurants,
        eq(restaurants.id, restaurantCatalog.restaurantId),
      )
      .where(
        and(
          eq(restaurantCatalog.restaurantId, id),
          eq(catalog.type, 'AMENITY'),
          published ? eq(restaurants.isPublished, true) : undefined,
        ),
      )
      .orderBy(asc(catalog.label));
  }
  private async attach(
    restaurantId: string,
    catalogId: string,
    type: CatalogType,
  ) {
    const [item] = await this.db
      .select({ id: catalog.id })
      .from(catalog)
      .where(and(eq(catalog.id, catalogId), eq(catalog.type, type)))
      .limit(1);
    if (!item) return null;
    const [row] = await this.db
      .insert(restaurantCatalog)
      .values({ restaurantId, catalogId })
      .returning();
    return row;
  }
  attachTag(id: string, item: string) {
    return this.attach(id, item, 'TAG');
  }
  attachAmenity(id: string, item: string) {
    return this.attach(id, item, 'AMENITY');
  }
  private async detach(
    restaurantId: string,
    catalogId: string,
    type: CatalogType,
  ) {
    const [item] = await this.db
      .select({ id: catalog.id })
      .from(catalog)
      .where(and(eq(catalog.id, catalogId), eq(catalog.type, type)))
      .limit(1);
    if (!item) return null;
    const [row] = await this.db
      .delete(restaurantCatalog)
      .where(
        and(
          eq(restaurantCatalog.restaurantId, restaurantId),
          eq(restaurantCatalog.catalogId, catalogId),
        ),
      )
      .returning();
    return row ?? null;
  }
  detachTag(id: string, item: string) {
    return this.detach(id, item, 'TAG');
  }
  detachAmenity(id: string, item: string) {
    return this.detach(id, item, 'AMENITY');
  }
}
