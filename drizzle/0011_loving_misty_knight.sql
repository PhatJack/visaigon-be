CREATE TABLE "amenities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" text NOT NULL,
	"icon" text,
	CONSTRAINT "amenities_label_unique" UNIQUE("label")
);
--> statement-breakpoint
ALTER TABLE "amenities" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "tags" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"icon" text,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "tags" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP INDEX "restaurant_amenities_restaurant_id_idx";--> statement-breakpoint
DROP INDEX "restaurant_tags_restaurant_name_uq";--> statement-breakpoint
DROP INDEX "restaurant_tags_name_idx";--> statement-breakpoint
ALTER TABLE "restaurant_amenities" ADD COLUMN "amenity_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "restaurant_tags" ADD COLUMN "tag_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "restaurant_amenities" ADD CONSTRAINT "restaurant_amenities_amenity_id_amenities_id_fk" FOREIGN KEY ("amenity_id") REFERENCES "public"."amenities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restaurant_tags" ADD CONSTRAINT "restaurant_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "restaurant_amenities_restaurant_amenity_uq" ON "restaurant_amenities" USING btree ("restaurant_id","amenity_id");--> statement-breakpoint
CREATE INDEX "restaurant_amenities_amenity_id_idx" ON "restaurant_amenities" USING btree ("amenity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "restaurant_tags_restaurant_tag_uq" ON "restaurant_tags" USING btree ("restaurant_id","tag_id");--> statement-breakpoint
CREATE INDEX "restaurant_tags_tag_id_idx" ON "restaurant_tags" USING btree ("tag_id");--> statement-breakpoint
ALTER TABLE "restaurant_amenities" DROP COLUMN "icon";--> statement-breakpoint
ALTER TABLE "restaurant_amenities" DROP COLUMN "label";--> statement-breakpoint
ALTER TABLE "restaurant_tags" DROP COLUMN "name";