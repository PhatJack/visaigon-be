-- Chạy thủ công sau khi đã tạo bảng public.categories bằng migration.
-- UUID và timestamps dùng mặc định. Chạy lại bỏ qua danh mục đã tồn tại.
BEGIN;
INSERT INTO public.categories (label, icon)
VALUES
  ('Bún bò', 'Soup'),
  ('Phở', 'Soup'),
  ('Bánh canh cua', 'Soup'),
  ('Nhậu', 'UtensilsCrossed'),
  ('Ăn vặt', 'Sandwich')
ON CONFLICT (label) DO NOTHING;
COMMIT;
