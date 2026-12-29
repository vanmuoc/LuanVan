-- ============================================================================
-- 002_gps_to_google_maps_url.sql
-- Nâng cấp NC-07: Chuyển hóa toàn bộ thuộc tính *_gps (dia_chi.dc_gps,
-- tinh.th_gps, xa.xa_gps) từ tọa độ 'lat,lng' / NULL sang đường dẫn Google Maps.
-- Idempotent (chạy lặp lại an toàn, không làm hỏng các link Google Maps đã lưu).
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

DO $$
DECLARE
  r RECORD;
  q_url TEXT;

  -- Hàm mã hóa UTF-8 percent-encoding tương đương encodeURIComponent() của JS
  -- dùng cục bộ trong khối DO (không sinh đối tượng DDL vĩnh viễn).
BEGIN
  -- 1. Chuyển đổi các bản ghi đang lưu tọa độ 'lat,lng' sang https://www.google.com/maps?q=lat,lng
  UPDATE dia_chi
  SET dc_gps = 'https://www.google.com/maps?q=' || regexp_replace(btrim(dc_gps), '\s+', '', 'g')
  WHERE dc_gps IS NOT NULL
    AND dc_gps ~ '^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$';

  UPDATE tinh
  SET th_gps = 'https://www.google.com/maps?q=' || regexp_replace(btrim(th_gps), '\s+', '', 'g')
  WHERE th_gps IS NOT NULL
    AND th_gps ~ '^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$';

  UPDATE xa
  SET xa_gps = 'https://www.google.com/maps?q=' || regexp_replace(btrim(xa_gps), '\s+', '', 'g')
  WHERE xa_gps IS NOT NULL
    AND xa_gps ~ '^\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?\s*$';

  -- 2. Sinh link tìm kiếm Google Maps chuẩn cho các Tỉnh đang có th_gps IS NULL / rỗng
  FOR r IN
    SELECT th_ma, btrim(th_ten) || ', Việt Nam' AS raw_q
    FROM tinh
    WHERE th_gps IS NULL OR btrim(th_gps) = ''
  LOOP
    SELECT 'https://www.google.com/maps/search/?api=1&query=' ||
           string_agg(
             CASE
               WHEN (b BETWEEN 48 AND 57) OR (b BETWEEN 65 AND 90) OR (b BETWEEN 97 AND 122) OR b IN (45, 46, 95, 126)
                 THEN chr(b)
               ELSE '%' || upper(lpad(to_hex(b), 2, '0'))
             END,
             '' ORDER BY idx
           )
    INTO q_url
    FROM (
      SELECT idx, get_byte(bytes, idx) AS b
      FROM (SELECT convert_to(r.raw_q, 'UTF8') AS bytes) s,
           LATERAL generate_series(0, octet_length(s.bytes) - 1) AS idx
    ) enc;

    UPDATE tinh SET th_gps = q_url WHERE th_ma = r.th_ma;
  END LOOP;

  -- 3. Sinh link tìm kiếm Google Maps chuẩn kèm tên Tỉnh cho các Xã đang có xa_gps IS NULL / rỗng
  FOR r IN
    SELECT x.xa_ma, btrim(x.xa_ten) || ', ' || btrim(t.th_ten) || ', Việt Nam' AS raw_q
    FROM xa x
    JOIN tinh t ON t.th_ma = x.th_ma
    WHERE x.xa_gps IS NULL OR btrim(x.xa_gps) = ''
  LOOP
    SELECT 'https://www.google.com/maps/search/?api=1&query=' ||
           string_agg(
             CASE
               WHEN (b BETWEEN 48 AND 57) OR (b BETWEEN 65 AND 90) OR (b BETWEEN 97 AND 122) OR b IN (45, 46, 95, 126)
                 THEN chr(b)
               ELSE '%' || upper(lpad(to_hex(b), 2, '0'))
             END,
             '' ORDER BY idx
           )
    INTO q_url
    FROM (
      SELECT idx, get_byte(bytes, idx) AS b
      FROM (SELECT convert_to(r.raw_q, 'UTF8') AS bytes) s,
           LATERAL generate_series(0, octet_length(s.bytes) - 1) AS idx
    ) enc;

    UPDATE xa SET xa_gps = q_url WHERE xa_ma = r.xa_ma;
  END LOOP;
END $$;

COMMIT;
