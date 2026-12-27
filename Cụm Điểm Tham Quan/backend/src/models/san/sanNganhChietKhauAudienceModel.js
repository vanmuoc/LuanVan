const db = require('../../config/db');

/**
 * KDL đang có dịch vụ hoặc điểm tham quan thuộc một ngành, kèm tên sản phẩm.
 * Không phân biệt trạng thái duyệt: hễ sản phẩm còn chọn ngành là KDL phải được báo.
 */
const listAudience = async (ndvMa, client = db) => (await client.query(
  `SELECT x.kdl_ma, k.kdl_ten, x.loai, x.ten
   FROM (
     SELECT dm.kdl_ma, 'dich-vu' AS loai, dv.dvkdl_ten AS ten
     FROM dichvu_kdl dv
     JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
     WHERE dv.ndv_ma = $1
     UNION ALL
     SELECT dm.kdl_ma, 'diem-tham-quan' AS loai, dtq.dtq_ten AS ten
     FROM diem_tham_quan dtq
     JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
     WHERE dtq.ndv_ma = $1
   ) x
   JOIN khudulich k ON k.kdl_ma = x.kdl_ma
   ORDER BY k.kdl_ten, x.loai, x.ten`,
  [ndvMa]
)).rows;

module.exports = { listAudience };
