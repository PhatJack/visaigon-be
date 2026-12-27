-- Địa chỉ theo Điều 1 Nghị quyết 1685/NQ-UBTVQH15 về sắp xếp đơn vị hành chính cấp xã của TP. Hồ Chí Minh.
-- https://vanban.chinhphu.vn/?pageid=27160&docid=214007
-- Mã phường khớp với dữ liệu public.wards trong Drizzle.
-- Tọa độ, điện thoại và giờ thứ Hai từ Google Maps (20/12/2026).
-- Website chỉ điền khi xác định được trang của quán. Các món và giá để trống.

BEGIN;

DO $$
DECLARE
  restaurant record;
  ward record;
BEGIN
  FOR restaurant IN
    SELECT * FROM (VALUES
      -- Cơm tấm
      ('Cơm Tấm Ba Ghiền', 'com-tam-ba-ghien', '84 Đặng Văn Ngữ', '27073',
        '02838461073', NULL, 10.7944422, 106.6693599, '07:00', '21:30'), -- https://www.google.com/maps?cid=7366964197470061140
      ('Cơm Tấm Mười', 'com-tam-muoi', '294/35 Xô Viết Nghệ Tĩnh', '26956',
        '0905414111', NULL, 10.8003169, 106.7124298, '17:00', '23:00'), -- https://www.google.com/maps?cid=17958067819121230319

      -- Bún bò Huế
      ('Bún Bò Huế Mỡ Nổi Cô Như', 'bun-bo-hue-co-nhu', '274/29 Võ Văn Tần', '27154',
        '0937937818', NULL, 10.7725252, 106.6855406, '11:00', '20:00'), -- https://www.google.com/maps?cid=7625849282498582958
      ('Bún Bò Huế 31', 'bun-bo-hue-31-mac-dinh-chi', '31 Mạc Đĩnh Chi', '26740',
        '02838277257', NULL, 10.7849122, 106.6991674, '06:00', '14:00'), -- https://www.google.com/maps?cid=5070435270548731976

      -- Bún đậu mắm tôm
      ('Đậu Homemade - Nguyễn Văn Tráng', 'dau-homemade-nguyen-van-trang', '1 Nguyễn Văn Tráng', '26743',
        '0939888284', 'https://dauhomemade.vn/dau-homemade-so-1-nguyen-van-trang-diem-hen-van-hoa-am-thuc-giua-long-quan-1/',
        10.7697017, 106.6925151, '10:00', '21:00'), -- https://www.google.com/maps?cid=518011677446893090
      ('Bún Đậu Mắm Tôm Tiến Hải', 'bun-dau-mam-tom-tien-hai-nguyen-tri-phuong', '409 Nguyễn Tri Phương', '27169',
        '0973525267', NULL, 10.7635485, 106.6678253, '09:30', '22:00'), -- https://www.google.com/maps?cid=4568787165925750969

      -- Hủ tiếu
      ('Hủ Tiếu Hồng Phát - Bàn Cờ', 'hu-tieu-hong-phat-ban-co', '389–391 Võ Văn Tần', '27154',
        '0911389391', 'https://hutieuhongphat.com/chi-nhanh-hong-phat-quan-3/',
        10.7705485, 106.6847932, '06:30', '22:30'), -- https://www.google.com/maps?cid=12606895230718277577
      ('Hủ Tiếu Mỹ Tho Thanh Xuân', 'hu-tieu-my-tho-thanh-xuan', '62 Tôn Thất Thiệp', '26740',
        '0909542097', NULL, 10.7735642, 106.7019620, '06:00', '14:00'), -- https://www.google.com/maps?cid=14821471374008385905

      -- Bánh mì
      ('Bánh Mì Huỳnh Hoa - Lê Thị Riêng', 'banh-mi-huynh-hoa-le-thi-rieng', '26 Lê Thị Riêng', '26743',
        '0338044646', 'https://banhmihuynhhoa.vn/', 10.7715226, 106.6923968, '06:00', '22:00'), -- https://www.google.com/maps?cid=7665333571196675420
      ('Bánh Mì Hòa Mã', 'banh-mi-hoa-ma', '53 Cao Thắng', '27154',
        NULL, NULL, 10.7702047, 106.6815941, '06:00', '11:00') -- https://www.google.com/maps?cid=6451965279201449399
    ) AS seed(name, slug, street_address, ward_code, phone, website, latitude, longitude, opening_time, closing_time)
  LOOP
    SELECT id, full_name INTO ward FROM public.wards WHERE code = restaurant.ward_code;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Thiếu mã phường % trong public.wards cho %', restaurant.ward_code, restaurant.name;
    END IF;

    INSERT INTO public.restaurants (
      name, slug, address, ward_id, phone, website, latitude, longitude, opening_time, closing_time
    )
    VALUES (
      restaurant.name, restaurant.slug,
      restaurant.street_address || ', ' || ward.full_name || ', TP. Hồ Chí Minh',
      ward.id, restaurant.phone, restaurant.website, restaurant.latitude, restaurant.longitude,
      restaurant.opening_time::time, restaurant.closing_time::time
    )
    ON CONFLICT (slug) DO NOTHING;
  END LOOP;
END;
$$;

COMMIT;

-- Bánh cuốn, bánh ướt, cao lầu, bánh khọt, chè và xôi.
-- Cùng nguồn hành chính và lịch tra cứu Google Maps như đợt trên.
-- Quán có nhiều ca thứ Hai lưu giờ mở ca đầu và đóng ca cuối.

BEGIN;

DO $$
DECLARE
  restaurant record;
  ward record;
BEGIN
  FOR restaurant IN
    SELECT * FROM (VALUES
      -- Bánh cuốn
      ('Bánh Cuốn Hải Nam', 'banh-cuon-hai-nam', '11A Cao Thắng', '27154',
        '02838393394', NULL, 10.7686905, 106.6833837, '06:30', '22:00'), -- https://www.google.com/maps?cid=837836024250832957
      ('Bánh Cuốn Tây Hồ 127', 'banh-cuon-tay-ho-127', '127 Đinh Tiên Hoàng', '26737',
        '02838200584', 'https://tayho127.com/', 10.7907050, 106.6969540, '05:30', '21:30'), -- https://www.google.com/maps?cid=7151154922053425995

      -- Bánh ướt
      ('Bánh Ướt Ban Mê Dĩa Chồng Dĩa', 'banh-uot-ban-me-cao-thang', '45B Cao Thắng', '27154',
        '0935558226', NULL, 10.7700424, 106.6818955, '09:00', '21:30'), -- https://www.google.com/maps?cid=10277633119170977830
      ('Chờ Chút - Bánh Ướt Lòng Gà Đà Lạt', 'cho-chut-banh-uot-long-ga-dang-van-ngu', '19 Đặng Văn Ngữ', '27073',
        '0706345099', NULL, 10.7958900, 106.6698263, '07:00', '21:00'), -- https://www.google.com/maps?cid=12523273521152264860

      -- Cao lầu
      -- Cô Ba Ân mở 10:30–14:00 và 16:30–20:30 vào thứ Hai.
      ('Cô Ba Ân - Cao Lầu Hội An', 'co-ba-an-cao-lau-hoi-an', '387/12 Cách Mạng Tháng Tám', '27163',
        '0353609606', NULL, 10.7804001, 106.6761571, '10:30', '20:30'), -- https://www.google.com/maps?cid=8771731083794743424
      ('Quán Cao Lầu Hội An - Võ Oanh', 'cao-lau-hoi-an-vo-oanh', '7C Võ Oanh', '26956',
        NULL, NULL, 10.8032984, 106.7192403, '16:00', '18:30'), -- https://www.google.com/maps?cid=12241202807988611015

      -- Bánh khọt
      ('Bánh Khọt Cô Ba Vũng Tàu', 'banh-khot-co-ba-vung-tau-tran-cao-van', '40B Trần Cao Vân', '27139',
        '02838237356', NULL, 10.7832760, 106.6963280, '08:30', '21:30'), -- https://www.google.com/maps?cid=5758120830651025081
      -- Dì Năm mở 08:30–15:00 và 17:00–21:30 vào thứ Hai.
      ('Bánh Khọt Dì Năm', 'banh-khot-di-nam-nguyen-trai', '150/18 Nguyễn Trãi', '26743',
        '0932004200', NULL, 10.7698490, 106.6902164, '08:30', '21:30'), -- https://www.google.com/maps?cid=1830742134133774333

      -- Chè
      -- Hiển Khánh mở 09:00–12:30 và 14:30–21:30 vào thứ Hai.
      ('Chè Hiển Khánh', 'che-hien-khanh', '718 Nguyễn Đình Chiểu', '27154',
        '0938683843', NULL, 10.7676530, 106.6797034, '09:00', '21:30'), -- https://www.google.com/maps?cid=13333512154686631696
      ('Chè Hà Ký', 'che-ha-ky', '138 Châu Văn Liêm', '27343',
        '0856393836', NULL, 10.7540957, 106.6586222, '10:00', '22:30'), -- https://www.google.com/maps?cid=2675914096062218185

      -- Xôi
      ('Xôi Gà, Xôi Xá Xíu Chợ Bà Chiểu', 'xoi-ga-xoi-xa-xiu-cho-ba-chieu', '318/1 Bùi Hữu Nghĩa', '26944',
        '0932066452', NULL, 10.8010758, 106.6990603, '15:00', '23:00'), -- https://www.google.com/maps?cid=3098012713985880830
      ('Xôi Gà Number One', 'xoi-ga-number-one-nguyen-trung-truc', '15 Nguyễn Trung Trực', '26743',
        '0908265767', NULL, 10.7737862, 106.6991986, '06:30', '20:30') -- https://www.google.com/maps?cid=537166860481733933
    ) AS seed(name, slug, street_address, ward_code, phone, website, latitude, longitude, opening_time, closing_time)
  LOOP
    SELECT id, full_name INTO ward FROM public.wards WHERE code = restaurant.ward_code;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Thiếu mã phường % trong public.wards cho %', restaurant.ward_code, restaurant.name;
    END IF;

    INSERT INTO public.restaurants (
      name, slug, address, ward_id, phone, website, latitude, longitude, opening_time, closing_time
    )
    VALUES (
      restaurant.name, restaurant.slug,
      restaurant.street_address || ', ' || ward.full_name || ', TP. Hồ Chí Minh',
      ward.id, restaurant.phone, restaurant.website, restaurant.latitude, restaurant.longitude,
      restaurant.opening_time::time, restaurant.closing_time::time
    )
    ON CONFLICT (slug) DO NOTHING;
  END LOOP;
END;
$$;

COMMIT;
