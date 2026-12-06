import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { restaurantAmenities, restaurantImages, restaurantTags, restaurants, wards } from '../db/schema.js';

@Injectable()
export class AdminRestaurantsRepository {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}
  listWards() { return this.db.select().from(wards).orderBy(asc(wards.fullName), asc(wards.code)); }
  listTagNames() { return this.db.selectDistinct({ name: restaurantTags.name }).from(restaurantTags).orderBy(asc(restaurantTags.name)); }
  listAmenities(restaurantId: string) { return this.db.select().from(restaurantAmenities).where(eq(restaurantAmenities.restaurantId, restaurantId)).orderBy(asc(restaurantAmenities.label)); }
  async createAmenity(restaurantId: string, data: { icon: string; label: string }) { const [row] = await this.db.insert(restaurantAmenities).values({ restaurantId, ...data }).returning(); return row; }
  async updateAmenity(restaurantId: string, id: string, data: { icon: string; label: string }) { const [row] = await this.db.update(restaurantAmenities).set(data).where(and(eq(restaurantAmenities.restaurantId, restaurantId), eq(restaurantAmenities.id, id))).returning(); return row; }
  async deleteAmenity(restaurantId: string, id: string) { const [row] = await this.db.delete(restaurantAmenities).where(and(eq(restaurantAmenities.restaurantId, restaurantId), eq(restaurantAmenities.id, id))).returning(); return row; }
  async restaurantExists(id: string) { const [row] = await this.db.select({ id: restaurants.id }).from(restaurants).where(eq(restaurants.id, id)); return !!row; }
  listImages(restaurantId: string) { return this.db.select().from(restaurantImages).where(eq(restaurantImages.restaurantId, restaurantId)).orderBy(asc(restaurantImages.sortOrder), asc(restaurantImages.createdAt), asc(restaurantImages.id)); }
  async findImage(restaurantId: string, id: string) { const [row] = await this.db.select().from(restaurantImages).where(and(eq(restaurantImages.restaurantId, restaurantId), eq(restaurantImages.id, id))); return row; }
  async deleteImage(restaurantId: string, id: string) { const [row] = await this.db.delete(restaurantImages).where(and(eq(restaurantImages.restaurantId, restaurantId), eq(restaurantImages.id, id))).returning(); return row; }
  async setCover(restaurantId: string, id: string) {
    return this.db.transaction(async (tx) => {
      await tx.select({ id: restaurants.id }).from(restaurants).where(eq(restaurants.id, restaurantId)).for('update');
      const [image] = await tx.select({ id: restaurantImages.id }).from(restaurantImages).where(and(eq(restaurantImages.restaurantId, restaurantId), eq(restaurantImages.id, id)));
      if (!image) return null;
      await tx.update(restaurantImages).set({ isCover: false }).where(eq(restaurantImages.restaurantId, restaurantId));
      const [updated] = await tx.update(restaurantImages).set({ isCover: true }).where(eq(restaurantImages.id, id)).returning();
      return updated;
    });
  }
}
