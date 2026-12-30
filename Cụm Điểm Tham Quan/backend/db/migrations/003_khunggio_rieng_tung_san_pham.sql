-- ============================================================================
-- 003_khunggio_rieng_tung_san_pham.sql
-- Chuyển cấu trúc Khung giờ từ quan hệ n-n dùng chung (khunggio_dvkdl,
-- khunggio_dtq) sang quan hệ 1-n thuộc riêng từng Dịch vụ hoặc Điểm tham quan
-- ngay trên bảng khunggiophucvu (1A + 2A + 3A).
-- Toàn bộ chạy trong 1 Transaction nguyên tử, tự nhân bản (clone) khung giờ
-- đang dùng chung để bảo toàn 100% lịch sử giá, tồn vé, lịch trình và vé điện tử.
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

-- 1. Thêm 2 cột khóa ngoại chủ sở hữu trên khunggiophucvu
ALTER TABLE khunggiophucvu
  ADD COLUMN IF NOT EXISTS dvkdl_ma VARCHAR(50),
  ADD COLUMN IF NOT EXISTS dtq_ma VARCHAR(50);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_khunggiophucvu_dvkdl_ma'
  ) THEN
    ALTER TABLE khunggiophucvu
      ADD CONSTRAINT fk_khunggiophucvu_dvkdl_ma
      FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma)
      ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_khunggiophucvu_dtq_ma'
  ) THEN
    ALTER TABLE khunggiophucvu
      ADD CONSTRAINT fk_khunggiophucvu_dtq_ma
      FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma)
      ON UPDATE CASCADE ON DELETE CASCADE;
  END IF;
END $$;

-- 2. Di trú & tách bản sao khung giờ từ 2 bảng nối + các bảng phát sinh
DO $$
DECLARE
  has_dv_tbl BOOLEAN;
  has_dtq_tbl BOOLEAN;
  max_seq INT;
  new_kg_ma VARCHAR(50);
  rec RECORD;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'khunggio_dvkdl'
  ) INTO has_dv_tbl;

  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'khunggio_dtq'
  ) INTO has_dtq_tbl;

  IF has_dv_tbl OR has_dtq_tbl THEN
    SELECT COALESCE(MAX(SUBSTRING(kgpvkdl_ma FROM 5)::int), 0)
    INTO max_seq
    FROM khunggiophucvu
    WHERE kgpvkdl_ma ~ '^KGPV\d+$';

    CREATE TEMP TABLE tmp_shift_owners (
      loai VARCHAR(10) NOT NULL,
      owner_ma VARCHAR(50) NOT NULL,
      kgpvkdl_ma VARCHAR(50) NOT NULL,
      is_linked BOOLEAN NOT NULL,
      PRIMARY KEY (loai, owner_ma, kgpvkdl_ma)
    ) ON COMMIT DROP;

    IF has_dv_tbl THEN
      INSERT INTO tmp_shift_owners (loai, owner_ma, kgpvkdl_ma, is_linked)
      SELECT 'dv', dvkdl_ma, kgpvkdl_ma, TRUE FROM khunggio_dvkdl
      ON CONFLICT DO NOTHING;
    END IF;

    INSERT INTO tmp_shift_owners (loai, owner_ma, kgpvkdl_ma, is_linked)
    SELECT DISTINCT 'dv', sub.dvkdl_ma, sub.kgpvkdl_ma, FALSE
    FROM (
      SELECT dvkdl_ma, kgpvkdl_ma FROM gia_dvkdl
      UNION
      SELECT dvkdl_ma, kgpvkdl_ma FROM dvkdl_tonngay
      UNION
      SELECT dvkdl_ma, kgpvkdl_ma FROM chitietlichtrinh_dvkdl
    ) sub
    ON CONFLICT (loai, owner_ma, kgpvkdl_ma) DO NOTHING;

    IF has_dtq_tbl THEN
      INSERT INTO tmp_shift_owners (loai, owner_ma, kgpvkdl_ma, is_linked)
      SELECT 'dtq', dtq_ma, kgpvkdl_ma, TRUE FROM khunggio_dtq
      ON CONFLICT DO NOTHING;
    END IF;

    INSERT INTO tmp_shift_owners (loai, owner_ma, kgpvkdl_ma, is_linked)
    SELECT DISTINCT 'dtq', sub.dtq_ma, sub.kgpvkdl_ma, FALSE
    FROM (
      SELECT dtq_ma, kgpvkdl_ma FROM giathamquan
      UNION
      SELECT dtq_ma, kgpvkdl_ma FROM dtq_tonngay
      UNION
      SELECT dtq_ma, kgpvkdl_ma FROM chitietlichtrinh_dtq
    ) sub
    ON CONFLICT (loai, owner_ma, kgpvkdl_ma) DO NOTHING;

    FOR rec IN
      SELECT
        o.loai,
        o.owner_ma,
        o.kgpvkdl_ma AS old_kg_ma,
        o.is_linked,
        ROW_NUMBER() OVER (
          PARTITION BY o.kgpvkdl_ma
          ORDER BY o.is_linked DESC, o.loai ASC, o.owner_ma ASC
        ) AS rn,
        k.kgpvkdl_ten,
        k.kgpvkdl_batdau,
        k.kgpvkdl_ketthuc,
        k.kgpvkdl_mota,
        k.kgpvkdl_trangthai,
        k.kdl_ma
      FROM tmp_shift_owners o
      JOIN khunggiophucvu k ON k.kgpvkdl_ma = o.kgpvkdl_ma
      ORDER BY o.kgpvkdl_ma ASC, rn ASC
    LOOP
      IF rec.rn = 1 THEN
        UPDATE khunggiophucvu
        SET dvkdl_ma = CASE WHEN rec.loai = 'dv' THEN rec.owner_ma ELSE NULL END,
            dtq_ma = CASE WHEN rec.loai = 'dtq' THEN rec.owner_ma ELSE NULL END,
            kgpvkdl_trangthai = (rec.kgpvkdl_trangthai AND rec.is_linked)
        WHERE kgpvkdl_ma = rec.old_kg_ma;
      ELSE
        max_seq := max_seq + 1;
        new_kg_ma := 'KGPV' || lpad(max_seq::text, 6, '0');

        INSERT INTO khunggiophucvu (
          kgpvkdl_ma, kgpvkdl_ten, kgpvkdl_batdau, kgpvkdl_ketthuc,
          kgpvkdl_mota, kgpvkdl_trangthai, kdl_ma, dvkdl_ma, dtq_ma
        ) VALUES (
          new_kg_ma,
          rec.kgpvkdl_ten,
          rec.kgpvkdl_batdau,
          rec.kgpvkdl_ketthuc,
          rec.kgpvkdl_mota,
          (rec.kgpvkdl_trangthai AND rec.is_linked),
          rec.kdl_ma,
          CASE WHEN rec.loai = 'dv' THEN rec.owner_ma ELSE NULL END,
          CASE WHEN rec.loai = 'dtq' THEN rec.owner_ma ELSE NULL END
        );

        IF rec.loai = 'dv' THEN
          UPDATE gia_dvkdl
          SET kgpvkdl_ma = new_kg_ma
          WHERE dvkdl_ma = rec.owner_ma AND kgpvkdl_ma = rec.old_kg_ma;

          UPDATE dvkdl_tonngay
          SET kgpvkdl_ma = new_kg_ma
          WHERE dvkdl_ma = rec.owner_ma AND kgpvkdl_ma = rec.old_kg_ma;

          -- ON UPDATE CASCADE tự đồng bộ sang ve_dv_kdl
          UPDATE chitietlichtrinh_dvkdl
          SET kgpvkdl_ma = new_kg_ma
          WHERE dvkdl_ma = rec.owner_ma AND kgpvkdl_ma = rec.old_kg_ma;
        ELSE
          UPDATE giathamquan
          SET kgpvkdl_ma = new_kg_ma
          WHERE dtq_ma = rec.owner_ma AND kgpvkdl_ma = rec.old_kg_ma;

          UPDATE dtq_tonngay
          SET kgpvkdl_ma = new_kg_ma
          WHERE dtq_ma = rec.owner_ma AND kgpvkdl_ma = rec.old_kg_ma;

          -- ON UPDATE CASCADE tự đồng bộ sang ve_dtq_kdl
          UPDATE chitietlichtrinh_dtq
          SET kgpvkdl_ma = new_kg_ma
          WHERE dtq_ma = rec.owner_ma AND kgpvkdl_ma = rec.old_kg_ma;
        END IF;
      END IF;
    END LOOP;
  END IF;

  -- Dọn các khung giờ nháp mồ côi chưa gắn bất kỳ sản phẩm nào
  DELETE FROM khunggiophucvu WHERE dvkdl_ma IS NULL AND dtq_ma IS NULL;
END $$;

-- 3. Bật ràng buộc XOR bắt buộc mỗi khung giờ thuộc đúng 1 DV hoặc đúng 1 ĐTQ
ALTER TABLE khunggiophucvu
  DROP CONSTRAINT IF EXISTS ck_khunggiophucvu_chusohuu_xor;
ALTER TABLE khunggiophucvu
  ADD CONSTRAINT ck_khunggiophucvu_chusohuu_xor
  CHECK (
    (dvkdl_ma IS NOT NULL AND dtq_ma IS NULL) OR
    (dvkdl_ma IS NULL AND dtq_ma IS NOT NULL)
  );

-- 4. Đổi FK kgpvkdl_ma trên 4 bảng giá & tồn ngày sang ON DELETE CASCADE
--    (giữ nguyên ON DELETE RESTRICT trên chitietlichtrinh_dvkdl & chitietlichtrinh_dtq)
ALTER TABLE dvkdl_tonngay DROP CONSTRAINT IF EXISTS fk_dvkdl_tonngay_kgpvkdl_ma;
ALTER TABLE dvkdl_tonngay
  ADD CONSTRAINT fk_dvkdl_tonngay_kgpvkdl_ma
  FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma)
  ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE gia_dvkdl DROP CONSTRAINT IF EXISTS fk_gia_dvkdl_kgpvkdl_ma;
ALTER TABLE gia_dvkdl
  ADD CONSTRAINT fk_gia_dvkdl_kgpvkdl_ma
  FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma)
  ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE dtq_tonngay DROP CONSTRAINT IF EXISTS fk_dtq_tonngay_kgpvkdl_ma;
ALTER TABLE dtq_tonngay
  ADD CONSTRAINT fk_dtq_tonngay_kgpvkdl_ma
  FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma)
  ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE giathamquan DROP CONSTRAINT IF EXISTS fk_giathamquan_kgpvkdl_ma;
ALTER TABLE giathamquan
  ADD CONSTRAINT fk_giathamquan_kgpvkdl_ma
  FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma)
  ON UPDATE CASCADE ON DELETE CASCADE;

-- 5. Xóa 2 bảng nối cũ và tạo index tra cứu theo sản phẩm
DROP TABLE IF EXISTS khunggio_dvkdl;
DROP TABLE IF EXISTS khunggio_dtq;

CREATE INDEX IF NOT EXISTS idx_khunggiophucvu_dvkdl_ma ON khunggiophucvu (dvkdl_ma);
CREATE INDEX IF NOT EXISTS idx_khunggiophucvu_dtq_ma ON khunggiophucvu (dtq_ma);

-- 6. Kiểm tra tính toàn vẹn nghiêm ngặt trước khi COMMIT
DO $$
DECLARE
  n_tables INT;
  n_bad_xor INT;
  n_mismatch INT;
BEGIN
  SELECT COUNT(*)::int INTO n_tables
  FROM information_schema.tables
  WHERE table_schema = 'public' AND table_type = 'BASE TABLE';

  SELECT COUNT(*)::int INTO n_bad_xor
  FROM khunggiophucvu
  WHERE NOT ((dvkdl_ma IS NOT NULL AND dtq_ma IS NULL) OR (dvkdl_ma IS NULL AND dtq_ma IS NOT NULL));

  SELECT (
    (SELECT COUNT(*)::int FROM gia_dvkdl g JOIN khunggiophucvu k ON k.kgpvkdl_ma = g.kgpvkdl_ma WHERE k.dvkdl_ma IS DISTINCT FROM g.dvkdl_ma) +
    (SELECT COUNT(*)::int FROM dvkdl_tonngay t JOIN khunggiophucvu k ON k.kgpvkdl_ma = t.kgpvkdl_ma WHERE k.dvkdl_ma IS DISTINCT FROM t.dvkdl_ma) +
    (SELECT COUNT(*)::int FROM chitietlichtrinh_dvkdl c JOIN khunggiophucvu k ON k.kgpvkdl_ma = c.kgpvkdl_ma WHERE k.dvkdl_ma IS DISTINCT FROM c.dvkdl_ma) +
    (SELECT COUNT(*)::int FROM giathamquan g JOIN khunggiophucvu k ON k.kgpvkdl_ma = g.kgpvkdl_ma WHERE k.dtq_ma IS DISTINCT FROM g.dtq_ma) +
    (SELECT COUNT(*)::int FROM dtq_tonngay t JOIN khunggiophucvu k ON k.kgpvkdl_ma = t.kgpvkdl_ma WHERE k.dtq_ma IS DISTINCT FROM t.dtq_ma) +
    (SELECT COUNT(*)::int FROM chitietlichtrinh_dtq c JOIN khunggiophucvu k ON k.kgpvkdl_ma = c.kgpvkdl_ma WHERE k.dtq_ma IS DISTINCT FROM c.dtq_ma)
  ) INTO n_mismatch;

  IF n_tables <> 73 OR n_bad_xor <> 0 OR n_mismatch <> 0 THEN
    RAISE EXCEPTION 'Kiểm tra sau migration 003 thất bại: tables=%, bad_xor=%, mismatch=%', n_tables, n_bad_xor, n_mismatch;
  END IF;
END $$;

COMMIT;
