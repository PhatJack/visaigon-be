ALTER TABLE "districts" RENAME TO "wards";
--> statement-breakpoint
ALTER TABLE "wards" RENAME CONSTRAINT "districts_code_unique" TO "wards_code_unique";
--> statement-breakpoint
ALTER TABLE "wards" RENAME CONSTRAINT "districts_slug_unique" TO "wards_slug_unique";
--> statement-breakpoint
ALTER TABLE "wards" ADD COLUMN "type" text;
--> statement-breakpoint
ALTER TABLE "wards" ADD COLUMN "type_label" text;
--> statement-breakpoint
UPDATE "wards"
SET "type" = CASE
  WHEN "full_name" LIKE 'Phường %' THEN 'WARD'
  WHEN "full_name" LIKE 'Xã %' THEN 'COMMUNE'
  WHEN "full_name" LIKE 'Đặc khu %' THEN 'SPECIAL_ZONE'
END,
"type_label" = CASE
  WHEN "full_name" LIKE 'Phường %' THEN 'Phường'
  WHEN "full_name" LIKE 'Xã %' THEN 'Xã'
  WHEN "full_name" LIKE 'Đặc khu %' THEN 'Đặc khu'
END;
--> statement-breakpoint
ALTER TABLE "wards" ALTER COLUMN "type" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "wards" ALTER COLUMN "type_label" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "restaurants" RENAME COLUMN "district_id" TO "ward_id";
--> statement-breakpoint
ALTER TABLE "restaurants" RENAME CONSTRAINT "restaurants_district_id_districts_id_fk" TO "restaurants_ward_id_wards_id_fk";
