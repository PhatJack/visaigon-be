-- Địa chỉ theo mô hình hai cấp của TP. Hồ Chí Minh, Nghị quyết 1685/NQ-UBTVQH15.
-- Mã phường đối chiếu từ vietnam-json/xa.json và dữ liệu seed trong Drizzle.
-- Mỗi URL dẫn đến trang chính thức của nhà hàng hoặc chi nhánh.
-- Google Maps (20/12/2026): tọa độ từ ghim địa điểm, giờ theo lịch thứ Hai
-- (mở ca đầu, đóng ca cuối). Phiên tra cứu không trả về khoảng giá bằng VND.

BEGIN;

DO $$
DECLARE
  restaurant record;
  ward record;
BEGIN
  FOR restaurant IN
    SELECT * FROM (VALUES
      ('Kitchen by the River', 'kitchen-by-the-river',
        'Mia Saigon, 2–4 Đường số 10', '27094',
        'https://www.miasaigon.com/culinary/kitchen-by-the-river/',
        10.8104404, 106.7509931, '06:30', '22:00'), -- https://www.google.com/maps?cid=14840406946500728725
      ('Café Cardinal', 'cafe-cardinal',
        'Tầng 6, The Reverie Saigon, 22–36 Nguyễn Huệ', '26740',
        'https://www.thereveriesaigon.com/restaurants-bars/cafe-cardinal/',
        10.7737284, 106.7046379, '06:30', '21:30'), -- https://www.google.com/maps?cid=16273628717459176690
      ('Long Triều', 'long-trieu',
        'Tầng 4, The Reverie Saigon, 22–36 Nguyễn Huệ', '26740',
        'https://www.thereveriesaigon.com/restaurants-bars/long-trieu/',
        10.7739212, 106.7050054, '11:00', '22:00'), -- https://www.google.com/maps?cid=317098968558178582
      ('Reflections Restaurant', 'reflections-caravelle-saigon',
        'Tầng 3, Caravelle Saigon, 19–23 Công trường Lam Sơn', '26740',
        'https://www.caravellehotel.com/reflections-restaurant/',
        10.7763559, 106.7036413, '11:00', '22:00'), -- https://www.google.com/maps?cid=13781887916782378254
      ('Restaurant Nineteen', 'restaurant-nineteen-caravelle-saigon',
        'Caravelle Saigon, 19–23 Công trường Lam Sơn', '26740',
        'https://www.caravellehotel.com/restaurant-nineteen/',
        10.7762617, 106.7036128, '06:00', '22:00'), -- https://www.google.com/maps?cid=13225210375131595467
      ('Pizza 4P''s Bến Thành', 'pizza-4ps-ben-thanh',
        '8 Thủ Khoa Huân', '26743', 'https://pizza4ps.com/vn/location/933/',
        10.7733610, 106.6976173, '11:00', '00:00'), -- https://www.google.com/maps?cid=10323362865545159556
      ('Pizza 4P''s Estella Place', 'pizza-4ps-estella-place',
        'Tầng 5, Estella Place, 88 Song Hành', '27097', 'https://pizza4ps.com/vn/location/938/',
        10.8018387, 106.7484405, '10:00', '22:00'), -- https://www.google.com/maps?cid=7407772127094560700
      ('Pizza 4P''s SC VivoCity', 'pizza-4ps-sc-vivocity',
        'Tầng trệt, SC VivoCity, 1058 Nguyễn Văn Linh', '27475', 'https://pizza4ps.com/vn/location/733/',
        10.7299015, 106.7042824, '10:00', '22:00'), -- https://www.google.com/maps?cid=13488197454489396000
      ('Pizza 4P''s Vincom Grand Park', 'pizza-4ps-vincom-grand-park',
        'Tầng 1, Vincom Mega Mall Grand Park, 88 Phước Thiện, khu phố Phước Thiện', '26833',
        'https://pizza4ps.com/vn/location/2638/',
        10.8431386, 106.8431456, '10:00', '22:00'), -- https://www.google.com/maps?cid=15660710633327724350
      ('Pizza 4P''s Hikari', 'pizza-4ps-hikari',
        'Hikari Complex, lô A11, A12, A16, đường Lý Thái Tổ', '25760',
        'https://pizza4ps.com/vn/location/680/',
        11.0587122, 106.6845806, '11:00', '22:00') -- https://www.google.com/maps?cid=13058547712685228144
    ) AS seed(name, slug, street_address, ward_code, website, latitude, longitude, opening_time, closing_time)
  LOOP
    SELECT id, full_name INTO ward FROM public.wards WHERE code = restaurant.ward_code;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Thiếu mã phường % trong public.wards cho %', restaurant.ward_code, restaurant.name;
    END IF;

    INSERT INTO public.restaurants (
      name, slug, address, ward_id, website, latitude, longitude, opening_time, closing_time
    )
    VALUES (restaurant.name, restaurant.slug,
      restaurant.street_address || ', ' || ward.full_name || ', TP. Hồ Chí Minh',
      ward.id, restaurant.website, restaurant.latitude, restaurant.longitude,
      restaurant.opening_time::time, restaurant.closing_time::time)
    ON CONFLICT (slug) DO UPDATE SET
      latitude = EXCLUDED.latitude,
      longitude = EXCLUDED.longitude,
      opening_time = EXCLUDED.opening_time,
      closing_time = EXCLUDED.closing_time,
      updated_at = now()
    WHERE (restaurants.latitude, restaurants.longitude, restaurants.opening_time, restaurants.closing_time)
      IS DISTINCT FROM (EXCLUDED.latitude, EXCLUDED.longitude, EXCLUDED.opening_time, EXCLUDED.closing_time);
  END LOOP;
END;
$$;

COMMIT;
