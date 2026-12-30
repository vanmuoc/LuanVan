-- ============================================================================
-- 003_khunggio_rieng_tung_san_pham.down.sql
-- Hoàn nguyên bảng khunggiophucvu về mô hình kèm 2 bảng nối khunggio_dvkdl,
-- khunggio_dtq (75 bảng).
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

CREATE TABLE IF NOT EXISTS khunggio_dvkdl (
    dvkdl_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_khunggio_dvkdl PRIMARY KEY (dvkdl_ma, kgpvkdl_ma),
    CONSTRAINT fk_khunggio_dvkdl_dvkdl_ma FOREIGN KEY (dvkdl_ma) REFERENCES dichvu_kdl (dvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_khunggio_dvkdl_kgpvkdl_ma FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS khunggio_dtq (
    dtq_ma VARCHAR(50) NOT NULL,
    kgpvkdl_ma VARCHAR(50) NOT NULL,
    CONSTRAINT pk_khunggio_dtq PRIMARY KEY (dtq_ma, kgpvkdl_ma),
    CONSTRAINT fk_khunggio_dtq_dtq_ma FOREIGN KEY (dtq_ma) REFERENCES diem_tham_quan (dtq_ma) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_khunggio_dtq_kgpvkdl_ma FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma) ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_khunggio_dvkdl_kgpvkdl_ma ON khunggio_dvkdl (kgpvkdl_ma);
CREATE INDEX IF NOT EXISTS idx_khunggio_dtq_kgpvkdl_ma ON khunggio_dtq (kgpvkdl_ma);

INSERT INTO khunggio_dvkdl (dvkdl_ma, kgpvkdl_ma)
SELECT dvkdl_ma, kgpvkdl_ma FROM khunggiophucvu WHERE dvkdl_ma IS NOT NULL
ON CONFLICT DO NOTHING;

INSERT INTO khunggio_dtq (dtq_ma, kgpvkdl_ma)
SELECT dtq_ma, kgpvkdl_ma FROM khunggiophucvu WHERE dtq_ma IS NOT NULL
ON CONFLICT DO NOTHING;

ALTER TABLE dvkdl_tonngay DROP CONSTRAINT IF EXISTS fk_dvkdl_tonngay_kgpvkdl_ma;
ALTER TABLE dvkdl_tonngay
  ADD CONSTRAINT fk_dvkdl_tonngay_kgpvkdl_ma
  FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma)
  ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE gia_dvkdl DROP CONSTRAINT IF EXISTS fk_gia_dvkdl_kgpvkdl_ma;
ALTER TABLE gia_dvkdl
  ADD CONSTRAINT fk_gia_dvkdl_kgpvkdl_ma
  FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma)
  ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE dtq_tonngay DROP CONSTRAINT IF EXISTS fk_dtq_tonngay_kgpvkdl_ma;
ALTER TABLE dtq_tonngay
  ADD CONSTRAINT fk_dtq_tonngay_kgpvkdl_ma
  FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma)
  ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE giathamquan DROP CONSTRAINT IF EXISTS fk_giathamquan_kgpvkdl_ma;
ALTER TABLE giathamquan
  ADD CONSTRAINT fk_giathamquan_kgpvkdl_ma
  FOREIGN KEY (kgpvkdl_ma) REFERENCES khunggiophucvu (kgpvkdl_ma)
  ON UPDATE CASCADE ON DELETE RESTRICT;

DROP INDEX IF EXISTS idx_khunggiophucvu_dvkdl_ma;
DROP INDEX IF EXISTS idx_khunggiophucvu_dtq_ma;

ALTER TABLE khunggiophucvu
  DROP CONSTRAINT IF EXISTS ck_khunggiophucvu_chusohuu_xor,
  DROP CONSTRAINT IF EXISTS fk_khunggiophucvu_dvkdl_ma,
  DROP CONSTRAINT IF EXISTS fk_khunggiophucvu_dtq_ma,
  DROP COLUMN IF EXISTS dvkdl_ma,
  DROP COLUMN IF EXISTS dtq_ma;

COMMIT;
