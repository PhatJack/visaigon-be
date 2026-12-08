ALTER TABLE "restaurant_catalog" RENAME TO "restaurants_catalogs";--> statement-breakpoint
ALTER TABLE "restaurants_catalogs" DROP CONSTRAINT "restaurant_catalog_restaurant_id_restaurants_id_fk";
--> statement-breakpoint
ALTER TABLE "restaurants_catalogs" DROP CONSTRAINT "restaurant_catalog_catalog_id_catalog_id_fk";
--> statement-breakpoint
DROP INDEX "restaurant_catalog_restaurant_item_uq";--> statement-breakpoint
DROP INDEX "restaurant_favourites_user_restaurant_uq";--> statement-breakpoint
DROP INDEX "restaurant_images_restaurant_id_idx";--> statement-breakpoint
ALTER TABLE "restaurants_catalogs" DROP CONSTRAINT "restaurant_catalog_pkey";--> statement-breakpoint
ALTER TABLE "restaurant_favourites" DROP CONSTRAINT "restaurant_favourites_pkey";--> statement-breakpoint
ALTER TABLE "restaurants_catalogs" ADD CONSTRAINT "restaurants_catalogs_restaurant_id_catalog_id_pk" PRIMARY KEY("restaurant_id","catalog_id");--> statement-breakpoint
ALTER TABLE "restaurant_favourites" ADD CONSTRAINT "restaurant_favourites_user_id_restaurant_id_pk" PRIMARY KEY("user_id","restaurant_id");--> statement-breakpoint
ALTER TABLE "restaurants_catalogs" ADD CONSTRAINT "restaurants_catalogs_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restaurants_catalogs" ADD CONSTRAINT "restaurants_catalogs_catalog_id_catalog_id_fk" FOREIGN KEY ("catalog_id") REFERENCES "public"."catalog"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "restaurant_images_cover_lookup_idx" ON "restaurant_images" USING btree ("restaurant_id","is_cover" DESC NULLS LAST,"sort_order");--> statement-breakpoint
ALTER TABLE "restaurants_catalogs" DROP COLUMN "id";--> statement-breakpoint
ALTER TABLE "restaurants_catalogs" DROP COLUMN "created_at";--> statement-breakpoint
ALTER TABLE "restaurant_favourites" DROP COLUMN "id";
