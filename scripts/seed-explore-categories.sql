-- Chạy thủ công sau migration 0023_category_type.sql.
-- Dùng tài khoản có quyền INSERT vào bảng (ví dụ: Supabase SQL Editor).
-- Chạy lại không tạo trùng và không thay đổi danh mục đã tồn tại.
-- UUID, created_at, updated_at dùng mặc định; ảnh có thể bổ sung trong admin.
-- Script không gán danh mục cho bất kỳ quán nào.

BEGIN;

INSERT INTO public.categories (label, slug, type)
VALUES
  ('Bánh mì', 'banh-mi', 'DISH'),
  ('Phở', 'pho', 'DISH'),
  ('Bún bò', 'bun-bo', 'DISH'),
  ('Bánh canh', 'banh-canh', 'DISH'),
  ('Bánh ướt', 'banh-uot', 'DISH'),
  ('Bánh cuốn', 'banh-cuon', 'DISH'),
  ('Bún đậu mắm tôm', 'bun-dau-mam-tom', 'DISH')
ON CONFLICT (label) DO NOTHING;

COMMIT;
