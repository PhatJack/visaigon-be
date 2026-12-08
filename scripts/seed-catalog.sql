-- Danh mục tiện ích và tags dành cho quán ăn Vị Sài Gòn.
-- Chạy sau các migration tạo bảng public.catalog, bằng tài khoản có quyền ghi
-- vào bảng (ví dụ: Supabase SQL Editor hoặc tài khoản migration).
-- Icon là tên chính xác trong visaigon-fe/lib/lucide-icons.ts.
-- Chạy lại sẽ bỏ qua mục đã có cùng (type, label), giữ nguyên dữ liệu hiện tại.
-- UUID và thời gian tạo/cập nhật dùng giá trị mặc định của bảng.

BEGIN;

-- Tiện ích: cơ sở vật chất và dịch vụ quán có thể cung cấp.
INSERT INTO public.catalog (type, label, icon)
VALUES
  ('AMENITY', 'Wifi miễn phí', 'Wifi'),
  ('AMENITY', 'Máy lạnh', 'Snowflake'),
  ('AMENITY', 'Chỗ để xe máy', 'CircleParking'),
  ('AMENITY', 'Chỗ đậu ô tô', 'Car'),
  ('AMENITY', 'Chỗ để xe đạp', 'Bike'),
  ('AMENITY', 'Thanh toán bằng thẻ', 'CreditCard'),
  ('AMENITY', 'Nhà vệ sinh', 'Toilet'),
  ('AMENITY', 'Lối đi cho xe lăn', 'Accessibility'),
  ('AMENITY', 'Ghế ăn cho trẻ em', 'Baby'),
  ('AMENITY', 'Cho phép mang thú cưng', 'Dog'),
  ('AMENITY', 'Chỗ ngồi ngoài trời', 'Trees'),
  ('AMENITY', 'Khu vực không hút thuốc', 'CigaretteOff'),
  ('AMENITY', 'Nhạc sống', 'Music'),
  ('AMENITY', 'Nước lọc miễn phí', 'GlassWater'),
  ('AMENITY', 'Nhận đặt bàn', 'Clock')
ON CONFLICT (type, label) DO NOTHING;

-- Tags: phong cách ẩm thực, phân khúc và dịp ăn uống phù hợp.
INSERT INTO public.catalog (type, label, icon)
VALUES
  ('TAG', 'Bình dân', 'Utensils'),
  ('TAG', 'Món chay', 'Vegan'),
  ('TAG', 'Món cay', 'Flame'),
  ('TAG', 'Ăn uống lành mạnh', 'Salad'),
  ('TAG', 'Hương vị truyền thống', 'Soup'),
  ('TAG', 'Phù hợp gia đình', 'Baby'),
  ('TAG', 'Hẹn hò', 'Sparkles'),
  ('TAG', 'Tụ tập bạn bè', 'UtensilsCrossed'),
  ('TAG', 'Đặc sản địa phương', 'MapPin'),
  ('TAG', 'Sang trọng', 'Gem'),
  ('TAG', 'Ăn sáng', 'Sun'),
  ('TAG', 'Ăn khuya', 'Clock'),
  ('TAG', 'Cà phê và trò chuyện', 'Coffee'),
  ('TAG', 'Ẩm thực đường phố', 'Utensils'),
  ('TAG', 'Món ngon đầu bếp', 'ChefHat')
ON CONFLICT (type, label) DO NOTHING;

COMMIT;
