ALTER TABLE "categories" ADD COLUMN "type" text;--> statement-breakpoint
-- Preserve category IDs and restaurant links. Review remaining DISH entries in admin.
UPDATE "categories"
SET "type" = CASE
  WHEN lower(trim("slug")) IN ('buffet', 'goi-mon', 'a-la-carte', 'alacarte')
    OR lower(trim("label")) IN ('buffet', 'gọi món', 'a la carte', 'à la carte')
    THEN 'SERVICE_STYLE'
  WHEN lower(trim("slug")) IN ('nha-hang', 'restaurant', 'quan-an', 'quan-ca-phe', 'ca-phe', 'cafe', 'coffee-shop', 'quan-nhau', 'nhau', 'bar', 'pub', 'beer-club', 'quan-tra-sua', 'tiem-banh')
    OR lower(trim("label")) IN ('nhà hàng', 'restaurant', 'quán ăn', 'quán cà phê', 'cà phê', 'cafe', 'coffee shop', 'quán nhậu', 'nhậu', 'bar', 'pub', 'beer club', 'quán trà sữa', 'tiệm bánh')
    THEN 'VENUE_TYPE'
  ELSE 'DISH'
END;--> statement-breakpoint
ALTER TABLE "categories" ALTER COLUMN "type" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_type_check" CHECK ("categories"."type" in ('DISH', 'VENUE_TYPE', 'SERVICE_STYLE'));
