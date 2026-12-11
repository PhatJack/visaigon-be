-- Chạy thủ công sau migration 0017_huge_talos.sql tạo public.categories.
-- Dùng tài khoản có quyền INSERT vào bảng (ví dụ: Supabase SQL Editor).
-- Chạy lại không tạo trùng và không thay đổi danh mục đã tồn tại.
-- UUID, created_at, updated_at dùng mặc định; icon để NULL.
-- Ảnh sticker /logo.png được cấu hình ở frontend, không lưu vào trường icon.
-- Script không gán danh mục cho bất kỳ quán nào.

BEGIN;

INSERT INTO public.categories (label)
VALUES
  ('Bánh mì'),
  ('Phở'),
  ('Bún bò'),
  ('Bánh canh'),
  ('Bánh ướt'),
  ('Bánh cuốn'),
  ('Bún đậu mắm tôm')
ON CONFLICT (label) DO NOTHING;

COMMIT;
