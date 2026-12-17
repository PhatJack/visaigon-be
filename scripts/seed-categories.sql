-- Chạy thủ công sau migration 0023_category_type.sql.
-- UUID và timestamps dùng mặc định. Chạy lại bỏ qua danh mục đã tồn tại.
BEGIN;
INSERT INTO public.categories (label, slug, type)
VALUES
  ('Bún bò', 'bun-bo', 'DISH'),
  ('Phở', 'pho', 'DISH'),
  ('Bánh canh cua', 'banh-canh-cua', 'DISH'),
  ('Nhậu', 'nhau', 'VENUE_TYPE'),
  ('Ăn vặt', 'an-vat', 'DISH')
ON CONFLICT (label) DO NOTHING;
COMMIT;
