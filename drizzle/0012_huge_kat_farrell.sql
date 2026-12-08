CREATE TABLE "catalog" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"label" text NOT NULL,
	"icon" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "catalog_type_check" CHECK ("catalog"."type" in ('TAG', 'AMENITY'))
);
--> statement-breakpoint
ALTER TABLE "catalog" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "restaurant_catalog" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"catalog_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "restaurant_catalog" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TEMP TABLE "catalog_migration_ids" ("old_id" uuid NOT NULL, "type" text NOT NULL, "new_id" uuid NOT NULL, PRIMARY KEY ("type", "old_id")) ON COMMIT DROP;--> statement-breakpoint
INSERT INTO "catalog_migration_ids" ("old_id", "type", "new_id") SELECT "id", 'TAG', "id" FROM "tags";--> statement-breakpoint
INSERT INTO "catalog_migration_ids" ("old_id", "type", "new_id") SELECT a."id", 'AMENITY', CASE WHEN EXISTS (SELECT 1 FROM "tags" t WHERE t."id" = a."id") THEN gen_random_uuid() ELSE a."id" END FROM "amenities" a;--> statement-breakpoint
INSERT INTO "catalog" ("id", "type", "label", "icon", "created_at", "updated_at") SELECT m."new_id", 'TAG', t."name", t."icon", t."created_at", t."created_at" FROM "tags" t JOIN "catalog_migration_ids" m ON m."old_id" = t."id" AND m."type" = 'TAG';--> statement-breakpoint
INSERT INTO "catalog" ("id", "type", "label", "icon") SELECT m."new_id", 'AMENITY', a."label", a."icon" FROM "amenities" a JOIN "catalog_migration_ids" m ON m."old_id" = a."id" AND m."type" = 'AMENITY';--> statement-breakpoint
INSERT INTO "restaurant_catalog" ("restaurant_id", "catalog_id", "created_at") SELECT rt."restaurant_id", m."new_id", rt."created_at" FROM "restaurant_tags" rt JOIN "catalog_migration_ids" m ON m."old_id" = rt."tag_id" AND m."type" = 'TAG';--> statement-breakpoint
INSERT INTO "restaurant_catalog" ("restaurant_id", "catalog_id") SELECT ra."restaurant_id", m."new_id" FROM "restaurant_amenities" ra JOIN "catalog_migration_ids" m ON m."old_id" = ra."amenity_id" AND m."type" = 'AMENITY';--> statement-breakpoint
DROP TABLE "amenities" CASCADE;--> statement-breakpoint
DROP TABLE "restaurant_amenities" CASCADE;--> statement-breakpoint
DROP TABLE "restaurant_tags" CASCADE;--> statement-breakpoint
DROP TABLE "tags" CASCADE;--> statement-breakpoint
ALTER TABLE "restaurant_catalog" ADD CONSTRAINT "restaurant_catalog_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restaurant_catalog" ADD CONSTRAINT "restaurant_catalog_catalog_id_catalog_id_fk" FOREIGN KEY ("catalog_id") REFERENCES "public"."catalog"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_type_label_uq" ON "catalog" USING btree ("type","label");--> statement-breakpoint
CREATE UNIQUE INDEX "restaurant_catalog_restaurant_item_uq" ON "restaurant_catalog" USING btree ("restaurant_id","catalog_id");--> statement-breakpoint
CREATE INDEX "restaurant_catalog_catalog_id_idx" ON "restaurant_catalog" USING btree ("catalog_id");
