CREATE TABLE "restaurant_menu_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"price" integer,
	CONSTRAINT "restaurant_menu_items_name_check" CHECK (length(trim("restaurant_menu_items"."name")) > 0),
	CONSTRAINT "restaurant_menu_items_price_check" CHECK ("restaurant_menu_items"."price" >= 0)
);
--> statement-breakpoint
ALTER TABLE "restaurant_menu_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "opening_time" time(0);--> statement-breakpoint
ALTER TABLE "restaurants" ADD COLUMN "closing_time" time(0);--> statement-breakpoint
ALTER TABLE "restaurant_menu_items" ADD CONSTRAINT "restaurant_menu_items_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "restaurant_menu_items_restaurant_id_idx" ON "restaurant_menu_items" USING btree ("restaurant_id");--> statement-breakpoint
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_opening_hours_pair_check" CHECK (("restaurants"."opening_time" is null) = ("restaurants"."closing_time" is null));