-- ============================================================================
-- 002_gps_to_google_maps_url.down.sql
-- Hoàn nguyên dữ liệu *_gps từ link https://www.google.com/maps?q=lat,lng
-- về chuỗi tọa độ 'lat,lng' và đặt lại NULL cho các link search Tỉnh/Xã tự sinh.
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

UPDATE dia_chi
SET dc_gps = substring(dc_gps FROM '^https?://(?:www\.)?google\.com/maps\?q=(-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?)$')
WHERE dc_gps ~ '^https?://(?:www\.)?google\.com/maps\?q=-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$';

UPDATE tinh
SET th_gps = CASE
  WHEN th_gps ~ '^https?://(?:www\.)?google\.com/maps\?q=-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$'
    THEN substring(th_gps FROM '^https?://(?:www\.)?google\.com/maps\?q=(-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?)$')
  WHEN th_gps LIKE 'https://www.google.com/maps/search/?api=1&query=%'
    THEN NULL
  ELSE th_gps
END;

UPDATE xa
SET xa_gps = CASE
  WHEN xa_gps ~ '^https?://(?:www\.)?google\.com/maps\?q=-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$'
    THEN substring(xa_gps FROM '^https?://(?:www\.)?google\.com/maps\?q=(-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?)$')
  WHEN xa_gps LIKE 'https://www.google.com/maps/search/?api=1&query=%'
    THEN NULL
  ELSE xa_gps
END;

COMMIT;
