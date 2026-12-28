const db = require('../../config/db');

const q = (sql, params, client = db) => client.query(sql, params);

// Trả lại lượt mua đã cộng lúc checkout để thống kê KDL không bị thổi phồng khi đơn bị hủy.
const decrementDvPurchase = (ma, qty, client = db) => q(
  `UPDATE dichvu_kdl SET dvkdl_luotmua = GREATEST(COALESCE(dvkdl_luotmua, 0) - $2, 0)
   WHERE dvkdl_ma = $1`,
  [ma, qty], client
);

const decrementDtqPurchase = (ma, qty, client = db) => q(
  `UPDATE diem_tham_quan SET dtq_luotmua = GREATEST(COALESCE(dtq_luotmua, 0) - $2, 0)
   WHERE dtq_ma = $1`,
  [ma, qty], client
);

/**
 * NC-04: từ nay hết hạn giữ chỗ sẽ tạo bản sao lịch trình (xem cloneForExpiry), không mở lại
 * lịch trình gốc vì lịch trình đã gắn hóa đơn. Hàm này chỉ giữ làm chốt phòng thủ: tuyệt đối
 * không mở lại lịch trình đã có hóa đơn.
 */
const reopenItinerary = (ltMa, hdMa, client = db) => q(
  `UPDATE lichtrinh lt
   SET lt_dadat = FALSE, lt_thoidiemcapnhat = NOW()
   WHERE lt.lt_ma = $1 AND lt.lt_dadat = TRUE
     AND NOT EXISTS (SELECT 1 FROM hoadonkhudulich h0 WHERE h0.lt_ma = lt.lt_ma)
     AND NOT EXISTS (
       SELECT 1 FROM hoadonkhudulich h
       JOIN LATERAL (
         SELECT c.ttd_ma FROM chitiettrangthai_hdkdl c
         WHERE c.hd_kdl_ma = h.hd_kdl_ma
         ORDER BY c.cttt_hdkdl_thoidiem DESC LIMIT 1
       ) s ON TRUE
       WHERE h.lt_ma = lt.lt_ma AND h.hd_kdl_ma <> $2
         AND s.ttd_ma IN ('CHO_THANH_TOAN', 'DA_THANH_TOAN')
     )`,
  [ltMa, hdMa], client
);

module.exports = { decrementDvPurchase, decrementDtqPurchase, reopenItinerary };
