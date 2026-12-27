const db = require('../../config/db');

const rows = async (sql, params, client = db) => (await client.query(sql, params)).rows;
const one = async (sql, params, client = db) => (await rows(sql, params, client))[0] || null;

/** Lịch sử mốc phí của một ngành (mới nhất trước), kèm cờ đã tới thời điểm áp dụng. */
const listChietKhau = (ndvMa, client = db) => rows(
  `SELECT pcks_thoidiem, pcks_phantram, (pcks_thoidiem <= NOW()) AS da_ap_dung
   FROM phichieckhausan WHERE ndv_ma = $1
   ORDER BY pcks_thoidiem DESC LIMIT 100`,
  [ndvMa],
  client
);

/** Mức đang áp dụng tại NOW() (dòng mới nhất có pcks_thoidiem <= NOW()). */
const findCurrent = (ndvMa, client = db) => one(
  `SELECT pcks_thoidiem, pcks_phantram FROM phichieckhausan
   WHERE ndv_ma = $1 AND pcks_thoidiem <= NOW()
   ORDER BY pcks_thoidiem DESC LIMIT 1`,
  [ndvMa],
  client
);

const findMilestone = (ndvMa, stmdtdlMa, thoidiem, client = db) => one(
  `SELECT pcks_thoidiem, pcks_phantram, (pcks_thoidiem > NOW()) AS chua_hieu_luc
   FROM phichieckhausan
   WHERE ndv_ma = $1 AND stmdtdl_ma = $2 AND pcks_thoidiem = $3`,
  [ndvMa, stmdtdlMa, thoidiem],
  client
);

const insertChietKhau = (ndvMa, stmdtdlMa, phantram, thoidiem, client = db) => one(
  `INSERT INTO phichieckhausan (pcks_thoidiem, pcks_phantram, ndv_ma, stmdtdl_ma)
   VALUES (COALESCE($4::timestamptz, NOW()), $1, $2, $3)
   RETURNING pcks_thoidiem, pcks_phantram, ndv_ma, stmdtdl_ma`,
  [phantram, ndvMa, stmdtdlMa, thoidiem || null],
  client
);

/** Chỉ sửa được mốc chưa hiệu lực (WHERE ... > NOW()); mốc đã áp dụng trả về null. */
const updateChietKhau = (ndvMa, stmdtdlMa, thoidiemCu, thoidiemMoi, phantram, client = db) => one(
  `UPDATE phichieckhausan
   SET pcks_thoidiem = COALESCE($4::timestamptz, pcks_thoidiem), pcks_phantram = $5
   WHERE ndv_ma = $1 AND stmdtdl_ma = $2 AND pcks_thoidiem = $3 AND pcks_thoidiem > NOW()
   RETURNING pcks_thoidiem, pcks_phantram, ndv_ma, stmdtdl_ma`,
  [ndvMa, stmdtdlMa, thoidiemCu, thoidiemMoi || null, phantram],
  client
);

/** Chỉ xóa được mốc chưa hiệu lực; trả về dòng vừa xóa hoặc null. */
const deleteChietKhau = async (ndvMa, stmdtdlMa, thoidiem, client = db) => {
  const removed = await rows(
    `DELETE FROM phichieckhausan
     WHERE ndv_ma = $1 AND stmdtdl_ma = $2 AND pcks_thoidiem = $3 AND pcks_thoidiem > NOW()
     RETURNING pcks_thoidiem, pcks_phantram`,
    [ndvMa, stmdtdlMa, thoidiem],
    client
  );
  return removed[0] || null;
};

module.exports = {
  listChietKhau,
  findCurrent,
  findMilestone,
  insertChietKhau,
  updateChietKhau,
  deleteChietKhau,
};
