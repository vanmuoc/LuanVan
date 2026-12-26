const db = require('../../config/db');

const lockVoucherKdl = async (ma, client = db) => (await client.query(
  'SELECT * FROM magiamgiakhudulich WHERE mgg_kdl_ma = $1 FOR UPDATE',
  [ma]
)).rows[0] || null;

const lockVoucherSan = async (ma, client = db) => (await client.query(
  'SELECT * FROM magiamgiasan WHERE mgg_san_ma = $1 FOR UPDATE',
  [ma]
)).rows[0] || null;

const decrementVoucherKdl = (ma, client = db) => client.query(
  'UPDATE magiamgiakhudulich SET mgg_kdl_soluongconlai = mgg_kdl_soluongconlai - 1 WHERE mgg_kdl_ma = $1',
  [ma]
);

const decrementVoucherSan = (ma, client = db) => client.query(
  'UPDATE magiamgiasan SET mgg_san_soluongconlai = mgg_san_soluongconlai - 1 WHERE mgg_san_ma = $1',
  [ma]
);

const listSanVouchers = async (totalCents, client = db) => (await client.query(
  `SELECT mgg_san_ma, mgg_san_ten, mgg_san_mota, mgg_san_phantramgiam, mgg_san_giatridontoithieu
   FROM magiamgiasan
   WHERE mgg_san_trangthai = TRUE AND NOW() BETWEEN mgg_san_thoidiembatdau AND mgg_san_thoidiemketthuc
     AND mgg_san_soluongconlai > 0 AND COALESCE(mgg_san_giatridontoithieu, 0) * 100 <= $1::numeric
   ORDER BY mgg_san_phantramgiam DESC, mgg_san_ma`,
  [String(totalCents)]
)).rows;

const listKdlVouchers = async (kdlMas, client = db) => (await client.query(
  `SELECT v.mgg_kdl_ma, v.mgg_kdl_ten, v.mgg_kdl_phantram, v.mgg_kdl_sotiengiamtoidamoilan,
          v.kdl_ma, k.kdl_ten
   FROM magiamgiakhudulich v JOIN khudulich k ON k.kdl_ma = v.kdl_ma
   WHERE v.mgg_kdl_trangthai = TRUE AND NOW() BETWEEN v.mgg_kdl_thoigianbatdau AND v.mgg_kdl_thoigianketthuc
     AND v.mgg_kdl_soluongconlai > 0 AND v.kdl_ma = ANY($1::text[])
   ORDER BY v.kdl_ma, v.mgg_kdl_ma`,
  [kdlMas]
)).rows;

module.exports = {
  lockVoucherKdl,
  lockVoucherSan,
  decrementVoucherKdl,
  decrementVoucherSan,
  listSanVouchers,
  listKdlVouchers,
};
