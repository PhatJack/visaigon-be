LOCK TABLE "categories" IN ACCESS EXCLUSIVE MODE;--> statement-breakpoint
-- Preserve unique slugs; fill missing slugs and resolve collisions before adding constraints.
DO $migration$
DECLARE
  category_row record;
  base_slug text;
  candidate text;
  suffix integer;
BEGIN
  FOR category_row IN SELECT id, label, slug FROM "categories" ORDER BY created_at, id LOOP
    IF category_row.slug IS NOT NULL AND btrim(category_row.slug) <> ''
      AND NOT EXISTS (SELECT 1 FROM "categories" WHERE slug = category_row.slug AND id <> category_row.id) THEN
      CONTINUE;
    END IF;

    IF category_row.slug IS NULL OR btrim(category_row.slug) = '' THEN
      base_slug := trim(both '-' FROM regexp_replace(
        translate(regexp_replace(normalize(lower(category_row.label), NFD), U&'[\0300-\036F]', '', 'g'), 'đ', 'd'),
        '[^a-z0-9]+', '-', 'g'
      ));
      IF base_slug = '' THEN
        base_slug := 'category-' || category_row.id::text;
      END IF;
    ELSE
      base_slug := category_row.slug;
    END IF;

    candidate := base_slug;
    suffix := 0;
    WHILE EXISTS (SELECT 1 FROM "categories" WHERE slug = candidate AND id <> category_row.id) LOOP
      suffix := suffix + 1;
      candidate := base_slug || '-' || suffix;
    END LOOP;
    UPDATE "categories" SET slug = candidate WHERE id = category_row.id;
  END LOOP;
END
$migration$;--> statement-breakpoint
ALTER TABLE "categories" ALTER COLUMN "slug" SET NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "categories_slug_uq" ON "categories" USING btree ("slug");
