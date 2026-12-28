const db = require('../../config/db');

// Ảnh album chỉ dùng cho thẻ sản phẩm (rê chuột mới hiện ảnh phụ) nên giới hạn 5 ảnh/sản phẩm
// để payload danh sách không phình khi mỗi KDL có nhiều dịch vụ.
const CAP = 5;

async function rows(sql, params, client = db) {
  const res = await client.query(sql, params);
  return res.rows;
}

const ANH_DICH_VU = `SELECT t.ma, t.link, t.thutu FROM (
  SELECT h.dvkdl_ma AS ma, h.hadvkdl_link AS link, h.hadvkdl_thutu AS thutu,
         ROW_NUMBER() OVER (PARTITION BY h.dvkdl_ma ORDER BY h.hadvkdl_thutu ASC) AS rn
    FROM hinhanhdvkdl h
   WHERE h.dvkdl_ma = ANY($1::varchar[])
) t WHERE t.rn <= $2 ORDER BY t.ma, t.rn`;

const ANH_DIEM_THAM_QUAN = `SELECT t.ma, t.link, t.thutu FROM (
  SELECT h.dtq_ma AS ma, h.hadtq_link AS link, h.hadtq_sothutu AS thutu,
         ROW_NUMBER() OVER (PARTITION BY h.dtq_ma ORDER BY h.hadtq_sothutu ASC) AS rn
    FROM hinhanhdtq h
   WHERE h.dtq_ma = ANY($1::varchar[])
) t WHERE t.rn <= $2 ORDER BY t.ma, t.rn`;

const listAnhDichVuTheoMa = (ids, cap = CAP) => (ids.length ? rows(ANH_DICH_VU, [ids, cap]) : []);
const listAnhDiemThamQuanTheoMa = (ids, cap = CAP) => (ids.length ? rows(ANH_DIEM_THAM_QUAN, [ids, cap]) : []);

module.exports = { listAnhDichVuTheoMa, listAnhDiemThamQuanTheoMa };
