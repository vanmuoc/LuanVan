const db = require('../../config/db');

/**
 * Danh mục ngành dịch vụ kèm mức phí chiết khấu sàn.
 * - `*_hien_hanh`: dòng mới nhất có `pcks_thoidiem <= mốc xem` (mặc định NOW()).
 * - `*_sap_ap_dung`: dòng sớm nhất có `pcks_thoidiem > mốc xem` (mốc kế tiếp).
 *
 * `asOf` là ISO UTC; null/undefined nghĩa là xem tại thời điểm hiện tại (NOW()).
 * Đây là nguồn SQL duy nhất cho cây ngành (admin + danh mục công khai).
 */
const SQL = `SELECT n.ndv_ma, n.ndv_ten, n.ndv_mota, n.ndv_icon, n.ndv_ma_cha,
       (SELECT COUNT(*)::int FROM nganhdichvu c WHERE c.ndv_ma_cha = n.ndv_ma) AS so_con,
       hien.pcks_phantram AS pcks_phantram_hien_hanh,
       hien.pcks_thoidiem AS pcks_thoidiem_hien_hanh,
       sap.pcks_phantram AS pcks_phantram_sap_ap_dung,
       sap.pcks_thoidiem AS pcks_thoidiem_sap_ap_dung
FROM nganhdichvu n
LEFT JOIN LATERAL (
  SELECT pcks_phantram, pcks_thoidiem FROM phichieckhausan
  WHERE ndv_ma = n.ndv_ma AND pcks_thoidiem <= COALESCE($1::timestamptz, NOW())
  ORDER BY pcks_thoidiem DESC LIMIT 1
) hien ON TRUE
LEFT JOIN LATERAL (
  SELECT pcks_phantram, pcks_thoidiem FROM phichieckhausan
  WHERE ndv_ma = n.ndv_ma AND pcks_thoidiem > COALESCE($1::timestamptz, NOW())
  ORDER BY pcks_thoidiem ASC LIMIT 1
) sap ON TRUE
ORDER BY n.ndv_ten ASC
LIMIT 1000`;

async function listNganhDichVu(asOf = null, client = db) {
  const { rows } = await client.query(SQL, [asOf || null]);
  return rows.map((row) => ({ ...row, is_leaf: row.so_con === 0 }));
}

module.exports = { listNganhDichVu };
