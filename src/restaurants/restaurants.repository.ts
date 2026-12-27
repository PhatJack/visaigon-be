import { InjectDrizzle } from '@nestjs/drizzle';
import { BadRequestException, Injectable } from '@nestjs/common';
import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gt,
  ilike,
  inArray,
  sql,
} from 'drizzle-orm';
import type { Database } from '../db/database.js';
import { measureQuery } from '../db/measure-query.js';
import type { RestaurantExtras } from './restaurants.types.js';
import {
  catalog,
  categories,
  restaurantCategories,
  restaurantCatalog,
  restaurantImages,
  restaurantMenuItems,
  restaurants,
  wards,
} from '../db/schema.js';
import type {
  CreateRestaurant,
  UpdateRestaurant,
  RestaurantListQuery,
} from './restaurants.schemas.js';

// Keep the outer reference qualified inside aggregate SQL in a single-table SELECT.
const outerRestaurantId = sql.raw('"restaurants"."id"');

@Injectable()
export class RestaurantsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  listSitemap() {
    return this.db
      .select({ slug: restaurants.slug, updatedAt: restaurants.updatedAt })
      .from(restaurants)
      .where(eq(restaurants.isPublished, true))
  }

  async listAdminPage(
    page: number,
    limit: number,
    search: string,
    status: 'all' | 'published' | 'draft',
  ) {
    const conditions = [];
    if (search)
      conditions.push(
        ilike(restaurants.name, `%${search.replace(/[\\%_]/g, '\\$&')}%`),
      );
    if (status !== 'all')
      conditions.push(eq(restaurants.isPublished, status === 'published'));
    const where = and(...conditions);
    const [items, [result]] = await Promise.all([
      this.db
        .select(this.restaurantWithCoverImage())
        .from(restaurants)
        .where(where)
        .orderBy(desc(restaurants.updatedAt), asc(restaurants.id))
        .limit(limit)
        .offset((page - 1) * limit),
      this.db.select({ total: count() }).from(restaurants).where(where),
    ]);
    return { items, total: result?.total ?? 0 };
  }

  list(limit: number, after?: string, publishedOnly = true) {
    const conditions = [];
    if (publishedOnly) conditions.push(eq(restaurants.isPublished, true));
    if (after) conditions.push(gt(restaurants.id, after));
    return this.db
      .select(this.restaurantWithCoverImage())
      .from(restaurants)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(asc(restaurants.id))
      .limit(limit);
  }

  async listPaginated(
    page: number,
    limit: number,
    query: RestaurantListQuery = {
      page,
      limit,
      search: '',
      amenityIds: [],
      tagIds: [],
      categoryIds: [],
    },
  ) {
    const conditions = [eq(restaurants.isPublished, true)];
    if (query.search)
      conditions.push(
        ilike(restaurants.name, `%${query.search.replace(/[\\%_]/g, '\\$&')}%`),
      );
    if (query.wardId) conditions.push(eq(restaurants.wardId, query.wardId));
    for (const [ids, type] of [
      [query.amenityIds, 'AMENITY'],
      [query.tagIds, 'TAG'],
    ] as const) {
      if (ids.length)
        conditions.push(
          sql`exists (select 1 from ${restaurantCatalog} inner join ${catalog} on ${catalog.id} = ${restaurantCatalog.catalogId} where ${restaurantCatalog.restaurantId} = ${restaurants.id} and ${catalog.type} = ${type} and ${inArray(catalog.id, ids)})`,
        );
    }
    if (query.categoryIds.length)
      conditions.push(
        sql`exists (select 1 from ${restaurantCategories} where ${restaurantCategories.restaurantId} = ${restaurants.id} and ${inArray(restaurantCategories.categoryId, query.categoryIds)})`,
        // OR within each category type; AND across the selected types.
        sql`(select count(distinct ${categories.type}) from ${restaurantCategories} inner join ${categories} on ${categories.id} = ${restaurantCategories.categoryId} where ${restaurantCategories.restaurantId} = ${restaurants.id} and ${inArray(categories.id, query.categoryIds)}) = (select count(distinct ${categories.type}) from ${categories} where ${inArray(categories.id, query.categoryIds)})`,
      );
    const distance =
      query.latitude !== undefined && query.longitude !== undefined
        ? sql<number>`(6371.0088 * 2 * asin(sqrt(least(1.0, greatest(0.0, power(sin(radians((${restaurants.latitude}::double precision - ${query.latitude}) / 2)), 2) + cos(radians(${query.latitude})) * cos(radians(${restaurants.latitude}::double precision)) * power(sin(radians((${restaurants.longitude}::double precision - ${query.longitude}) / 2)), 2))))))`
        : undefined;
    if (distance)
      conditions.push(
        sql`${restaurants.latitude} between -90 and 90 and ${restaurants.longitude} between -180 and 180 and ${distance} <= 5`,
      );
    const where = and(...conditions);
    const offset = (page - 1) * limit;
    const { coverImageUrl } = this.restaurantWithCoverImage();

    const [items, [countResult]] = await Promise.all([
      this.db
        .select({
          id: restaurants.id,
          name: restaurants.name,
          slug: restaurants.slug,
          description: restaurants.description,
          address: restaurants.address,
          minPrice: restaurants.minPrice,
          maxPrice: restaurants.maxPrice,
          latitude: restaurants.latitude,
          longitude: restaurants.longitude,
          coverImageUrl,
          ...(distance ? { distanceKm: distance } : {}),
        })
        .from(restaurants)
        .where(where)
        .orderBy(
          ...(distance
            ? [asc(distance), asc(restaurants.id)]
            : [asc(restaurants.id)]),
        )
        .limit(limit)
        .offset(offset),
      this.db.select({ total: count() }).from(restaurants).where(where),
    ]);

    return { items, total: countResult?.total ?? 0 };
  }

  async searchOptions() {
    const [areas, entries, categoryItems] = await Promise.all([
      this.db
        .select({ id: wards.id, code: wards.code, label: wards.fullName })
        .from(wards)
        .orderBy(asc(wards.fullName), asc(wards.id)),
      this.db
        .select({ id: catalog.id, label: catalog.label, type: catalog.type })
        .from(catalog)
        .orderBy(asc(catalog.label), asc(catalog.id)),
      this.db
        .select({ id: categories.id, type: categories.type, label: categories.label, slug: categories.slug, image: categories.image })
        .from(categories)
        .orderBy(asc(categories.label), asc(categories.id)),
    ]);
    return {
      wards: areas,
      categories: categoryItems,
      amenities: entries.filter((item) => item.type === 'AMENITY'),
      tags: entries.filter((item) => item.type === 'TAG'),
    };
  }

  listRandomWardsWithRestaurants(limit = 7) {
    return this.db
      .select({
        id: wards.id,
        name: wards.name,
        fullName: wards.fullName,
        typeLabel: wards.typeLabel,
        restaurantCount: sql<number>`count(${restaurants.id})::int`,
      })
      .from(wards)
      .innerJoin(
        restaurants,
        and(
          eq(restaurants.wardId, wards.id),
          eq(restaurants.isPublished, true),
        ),
      )
      .groupBy(wards.id)
      .orderBy(sql`random()`)
      .limit(limit);
  }

  async findBySlug(slug: string, publishedOnly = true) {
    const query = this.db
      .select({
        ...this.restaurantWithCoverImage(),
        menuItems: sql<(typeof restaurantMenuItems.$inferSelect)[]>`coalesce((
          select json_agg(json_build_object(
            'id', ${restaurantMenuItems.id},
            'restaurantId', ${restaurantMenuItems.restaurantId},
            'name', ${restaurantMenuItems.name},
            'description', ${restaurantMenuItems.description},
            'price', ${restaurantMenuItems.price}
          ) order by ${restaurantMenuItems.name}, ${restaurantMenuItems.id})
          from ${restaurantMenuItems}
          where ${restaurantMenuItems.restaurantId} = ${outerRestaurantId}
        ), '[]'::json)`,
      })
      .from(restaurants)
      .where(
        and(
          eq(restaurants.slug, slug),
          publishedOnly ? eq(restaurants.isPublished, true) : undefined,
        ),
      )
      .limit(1);
    const [restaurant] = await measureQuery('restaurants.findBySlug', () => query);
    return restaurant ?? null;
  }

  async findExtrasBySlug(slug: string) {
    // Aggregate each relation separately to avoid multiplying rows across joins.
    const catalogItems = (type: 'TAG' | 'AMENITY') => sql<RestaurantExtras['tags']>`coalesce((
      select json_agg(json_build_object('id', ${catalog.id}, 'label', ${catalog.label}, 'icon', ${catalog.icon}) order by ${catalog.label}, ${catalog.id})
      from ${restaurantCatalog} inner join ${catalog} on ${catalog.id} = ${restaurantCatalog.catalogId}
      where ${restaurantCatalog.restaurantId} = ${outerRestaurantId} and ${catalog.type} = ${type}
    ), '[]'::json)`;
    const query = this.db
      .select({
        tags: catalogItems('TAG'),
        amenities: catalogItems('AMENITY'),
        categories: sql<RestaurantExtras['categories']>`coalesce((
          select json_agg(json_build_object('id', ${categories.id}, 'type', ${categories.type}, 'label', ${categories.label}, 'slug', ${categories.slug}, 'image', ${categories.image}) order by ${categories.label}, ${categories.id})
          from ${restaurantCategories} inner join ${categories} on ${categories.id} = ${restaurantCategories.categoryId}
          where ${restaurantCategories.restaurantId} = ${outerRestaurantId}
        ), '[]'::json)`,
      })
      .from(restaurants)
      .where(and(eq(restaurants.slug, slug), eq(restaurants.isPublished, true)))
      .limit(1);
    const [extras] = await measureQuery('restaurants.findExtrasBySlug', () => query);
    return extras ?? null;
  }

  async findById(id: string) {
    const [restaurant] = await this.db
      .select({ id: restaurants.id })
      .from(restaurants)
      .where(eq(restaurants.id, id))
      .limit(1);
    return restaurant ?? null;
  }

  async findAdminById(id: string) {
    const [restaurant] = await this.db
      .select(this.restaurantWithCoverImage())
      .from(restaurants)
      .where(eq(restaurants.id, id))
      .limit(1);
    return restaurant
      ? { ...restaurant, menuItems: await this.listMenuItems(restaurant.id) }
      : null;
  }

  private listMenuItems(restaurantId: string) {
    return this.db
      .select()
      .from(restaurantMenuItems)
      .where(eq(restaurantMenuItems.restaurantId, restaurantId))
      .orderBy(asc(restaurantMenuItems.name), asc(restaurantMenuItems.id));
  }

  private restaurantWithCoverImage() {
    const coverImage = this.db
      .select({ imageUrl: restaurantImages.imageUrl })
      .from(restaurantImages)
      .where(eq(restaurantImages.restaurantId, restaurants.id))
      .orderBy(
        sql`${restaurantImages.isCover} desc nulls last`,
        asc(restaurantImages.sortOrder),
        asc(restaurantImages.createdAt),
        asc(restaurantImages.id),
      )
      .limit(1);

    return {
      ...getTableColumns(restaurants),
      coverImageUrl: sql<string | null>`(${coverImage})`,
    };
  }

  async create({
    categoryIds = [],
    tagIds = [],
    amenityIds = [],
    menuItems = [],
    ...values
  }: CreateRestaurant) {
    return this.db.transaction(async (tx) => {
      const ids = [...tagIds, ...amenityIds];
      if (ids.length) {
        const found = await tx
          .select({ id: catalog.id, type: catalog.type })
          .from(catalog)
          .where(inArray(catalog.id, ids))
          .for('share');
        const types = new Map(found.map((item) => [item.id, item.type]));
        if (
          tagIds.some((id) => types.get(id) !== 'TAG') ||
          amenityIds.some((id) => types.get(id) !== 'AMENITY')
        ) {
          throw new BadRequestException('Invalid tag or amenity');
        }
      }
      if (categoryIds.length) {
        const found = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(inArray(categories.id, categoryIds))
          .for('share');
        if (found.length !== categoryIds.length)
          throw new BadRequestException('Invalid category');
      }
      const [restaurant] = await tx
        .insert(restaurants)
        .values(values)
        .returning();
      if (ids.length) {
        await tx.insert(restaurantCatalog).values(
          ids.map((catalogId) => ({
            restaurantId: restaurant.id,
            catalogId,
          })),
        );
      }
      if (categoryIds.length) {
        await tx
          .insert(restaurantCategories)
          .values(
            categoryIds.map((categoryId) => ({
              restaurantId: restaurant.id,
              categoryId,
            })),
          );
      }
      if (menuItems.length) {
        await tx
          .insert(restaurantMenuItems)
          .values(
            menuItems.map((item) => ({ ...item, restaurantId: restaurant.id })),
          );
      }
      return restaurant;
    });
  }

  async update(
    id: string,
    { tagIds, amenityIds, categoryIds, menuItems, ...values }: UpdateRestaurant,
  ) {
    return this.db.transaction(async (tx) => {
      // Updating first locks the restaurant row until all catalog changes commit.
      const [restaurant] = await tx
        .update(restaurants)
        .set({ ...values, updatedAt: new Date() })
        .where(eq(restaurants.id, id))
        .returning();
      if (!restaurant) return null;

      const ids = [...(tagIds ?? []), ...(amenityIds ?? [])];
      if (ids.length) {
        const found = await tx
          .select({ id: catalog.id, type: catalog.type })
          .from(catalog)
          .where(inArray(catalog.id, ids))
          .for('share');
        const types = new Map(found.map((item) => [item.id, item.type]));
        if (
          tagIds?.some((catalogId) => types.get(catalogId) !== 'TAG') ||
          amenityIds?.some((catalogId) => types.get(catalogId) !== 'AMENITY')
        ) {
          throw new BadRequestException('Invalid tag or amenity');
        }
      }

      if (categoryIds?.length) {
        const found = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(inArray(categories.id, categoryIds))
          .for('share');
        if (found.length !== categoryIds.length)
          throw new BadRequestException('Invalid category');
      }

      const replacedTypes: ('TAG' | 'AMENITY')[] = [];
      if (tagIds !== undefined) replacedTypes.push('TAG');
      if (amenityIds !== undefined) replacedTypes.push('AMENITY');
      if (replacedTypes.length) {
        await tx
          .delete(restaurantCatalog)
          .where(
            and(
              eq(restaurantCatalog.restaurantId, id),
              inArray(
                restaurantCatalog.catalogId,
                tx
                  .select({ id: catalog.id })
                  .from(catalog)
                  .where(inArray(catalog.type, replacedTypes)),
              ),
            ),
          );
      }
      if (ids.length) {
        await tx
          .insert(restaurantCatalog)
          .values(ids.map((catalogId) => ({ restaurantId: id, catalogId })));
      }
      if (categoryIds !== undefined) {
        await tx
          .delete(restaurantCategories)
          .where(eq(restaurantCategories.restaurantId, id));
        if (categoryIds.length) {
          await tx
            .insert(restaurantCategories)
            .values(
              categoryIds.map((categoryId) => ({
                restaurantId: id,
                categoryId,
              })),
            );
        }
      }
      if (menuItems !== undefined) {
        await tx
          .delete(restaurantMenuItems)
          .where(eq(restaurantMenuItems.restaurantId, id));
        if (menuItems.length) {
          await tx
            .insert(restaurantMenuItems)
            .values(menuItems.map((item) => ({ ...item, restaurantId: id })));
        }
      }
      return restaurant;
    });
  }

  async delete(id: string) {
    const [restaurant] = await this.db
      .delete(restaurants)
      .where(eq(restaurants.id, id))
      .returning({ id: restaurants.id });
    return restaurant ?? null;
  }

  listImageKeys(id: string) {
    return this.db
      .select({ storageKey: restaurantImages.storageKey })
      .from(restaurantImages)
      .where(eq(restaurantImages.restaurantId, id));
  }
}
