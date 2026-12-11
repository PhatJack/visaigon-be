CREATE TABLE "restaurant_amenities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"icon" text NOT NULL,
	"label" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "restaurant_amenities" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "restaurant_amenities" ADD CONSTRAINT "restaurant_amenities_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "restaurant_amenities_restaurant_id_idx" ON "restaurant_amenities" USING btree ("restaurant_id");