-- Nguon: scripts/restaurants-1.json (11 restaurants).
-- Chay toan bo script trong Supabase SQL Editor.
-- Chi INSERT; slug da ton tai se duoc bo qua, khong cap nhat du lieu cu.
-- Cac truong thieu duoc bo qua de dung NULL/default cua schema.
-- is_published mac dinh false; id va timestamps do database tu sinh.
-- ward_id duoc tra theo slug; neu chua co phuong thi de NULL.
-- Giu nguyen dia chi BreadTalk gom hai dia diem nhu JSON nguon.

BEGIN;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, opening_time, closing_time, phone
)
VALUES (
  'Nhà Hàng Con Gà Mái', 'nha-hang-con-ga-mai',
  'Số 181 Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '07:30:00', '21:30:00', '0905 486 146'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, opening_time, closing_time, phone, website
)
VALUES (
  'Hủ Tiếu Nam Vang Tường Phát', 'hu-tieu-nam-vang-tuong-phat',
  'Số 727 Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '05:30:00', '22:00:00', '0908 726 947', 'http://hutieunamvangtuongphat.com/'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, opening_time, closing_time, phone
)
VALUES (
  'Lẩu ếch Sáu Hiếu 2', 'lau-ech-sau-hieu-2',
  'Số 49 Đường số 14, Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '10:00:00', '22:00:00', '0794 409 975 & 0903 770 675'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, opening_time, closing_time, phone
)
VALUES (
  'Mì vịt tiềm - A Cón', 'mi-vit-tiem-a-con',
  'Số 557 Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '06:30:00', '21:00:00', '028 3894 3008'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, phone, website
)
VALUES (
  'Lẩu Tôm Đồng Quê', 'lau-tom-dong-que',
  'Số 740 Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '0937 999 941', 'https://tomdongque1.com/'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, opening_time, closing_time, phone, website
)
VALUES (
  'BreadTalk', 'breadtalk',
  'Số 56 Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh; Tầng 1, L1-11 Vincom Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '08:00:00', '22:00:00', '028 3894 6595', 'https://breadtalkvietnam.com/'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, opening_time, closing_time, phone, website
)
VALUES (
  'Gogi House', 'gogi-house',
  'B1-06 Vincom Quang Trung, số 190 Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '10:00:00', '21:30:00', '1900 6622', 'https://gogi.com.vn/'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, opening_time, closing_time, phone, website
)
VALUES (
  'King BBQ - Vua Nướng Hàn Quốc', 'king-bbq-vua-nuong-han-quoc',
  'B1-11 Vincom Quang Trung, số 190 Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '10:00:00', '22:00:00', '1900 234 546', 'https://kingbbq.vn/'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, opening_time, closing_time, phone, website
)
VALUES (
  'Bò tơ Nhân Phát', 'bo-to-nhan-phat',
  'Số 1058 Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '11:00:00', '23:00:00', '0888 350 325', 'https://botonhanphat.vn/'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, opening_time, closing_time, phone, website
)
VALUES (
  'Kichi - Kichi', 'kichi-kichi',
  'Số 1 Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '10:00:00', '21:00:00', '1900 6622', 'https://kichi.com.vn/'
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.restaurants (
  name, slug, address, ward_id, opening_time, closing_time, phone
)
VALUES (
  'Quán Ăn Bún Đậu NÀNG MƠ', 'quan-an-bun-dau-nang-mo',
  'Số 852 Quang Trung, Phường Thông Tây Hội, TP. Hồ Chí Minh',
  'c7007a5a-734f-4b91-9852-bc29a28b3f73',
  '09:00:00', '21:00:00', '0904 380 907'
)
ON CONFLICT (slug) DO NOTHING;

COMMIT;
