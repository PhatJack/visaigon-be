-- Sáu gu ăn uống ban đầu của TastePicker, lưu dưới dạng TAG trong catalog.
-- Chạy sau migration tạo public.catalog bằng tài khoản có quyền ghi vào bảng.
-- Chạy lại sẽ bỏ qua tag có cùng tên, giữ nguyên dữ liệu hiện tại.
BEGIN;

INSERT INTO public.catalog (type, label, icon)
VALUES
  ('TAG', 'Nước dùng đậm', 'Soup'),
  ('TAG', 'Cơm & Đồ nướng', 'Flame'),
  ('TAG', 'Bánh mì & Vặt', 'Sandwich'),
  ('TAG', 'Ốc & Lai rai', 'Fish'),
  ('TAG', 'Thanh ngọt', 'Leaf'),
  ('TAG', 'Ăn khuya hẻm', 'MoonStar')
ON CONFLICT (type, label) DO NOTHING;

COMMIT;
