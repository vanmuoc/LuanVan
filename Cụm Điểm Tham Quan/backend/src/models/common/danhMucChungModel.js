const db = require('../../config/db');

async function listTinh(client = db) {
  const { rows } = await client.query(
    `SELECT th_ma, th_ten, th_gps FROM tinh ORDER BY th_ten ASC LIMIT 200`
  );
  return rows;
}

async function listXaByTinh(thMa, client = db) {
  const { rows } = await client.query(
    `SELECT xa_ma, xa_ten, xa_gps, th_ma
     FROM xa
     WHERE ($1::varchar IS NULL OR th_ma = $1)
     ORDER BY xa_ten ASC
     LIMIT 1000`,
    [thMa || null]
  );
  return rows;
}

async function findXaByMa(xaMa, client = db) {
  const { rows } = await client.query(
    `SELECT x.xa_ma, x.xa_ten, x.xa_gps, x.th_ma, t.th_ten, t.th_gps
     FROM xa x
     JOIN tinh t ON t.th_ma = x.th_ma
     WHERE x.xa_ma = $1
     LIMIT 1`,
    [xaMa]
  );
  return rows[0] || null;
}

async function listNganHang(client = db) {
  const { rows } = await client.query(
    `SELECT nhg_ma, nhg_ten, nhg_logo, nhg_bin
     FROM nganhang
     ORDER BY nhg_ten ASC
     LIMIT 500`
  );
  return rows;
}

async function findNganHangByMa(nhgMa, client = db) {
  const { rows } = await client.query(
    `SELECT nhg_ma, nhg_ten, nhg_logo, nhg_bin
     FROM nganhang
     WHERE nhg_ma = $1
     LIMIT 1`,
    [nhgMa]
  );
  return rows[0] || null;
}

async function listDoiTuongVe(client = db) {
  const { rows } = await client.query(
    `SELECT dtv_ma, dtv_ten, dtv_mota FROM doi_tuong_ve ORDER BY dtv_ma ASC LIMIT 200`
  );
  return rows;
}

async function listLoaiDichVu(client = db) {
  const { rows } = await client.query(
    `SELECT ldvkql_ma, ldvkql_ten, ldvkql_mota, ldvkql_icon, ldvkql_danhgia
     FROM loaidichvukdl ORDER BY ldvkql_ten ASC LIMIT 500`
  );
  return rows;
}

async function listLoaiDiemThamQuan(client = db) {
  const { rows } = await client.query(
    `SELECT ldtq_ma, ldtq_ten, ldtq_mota, ldtq_icon, ldtq_danhgia
     FROM loaidiemthamquan ORDER BY ldtq_ten ASC LIMIT 500`
  );
  return rows;
}

async function listNganhDichVu(client = db) {
  const { rows } = await client.query(
    `SELECT n.ndv_ma, n.ndv_ten, n.ndv_mota, n.ndv_icon, n.ndv_ma_cha,
            (SELECT COUNT(*)::int FROM nganhdichvu c WHERE c.ndv_ma_cha = n.ndv_ma) AS so_con,
            p.pcks_phantram, p.pcks_thoidiem
     FROM nganhdichvu n
     LEFT JOIN LATERAL (
       SELECT pcks_phantram, pcks_thoidiem
       FROM phichieckhausan
       WHERE ndv_ma = n.ndv_ma
       ORDER BY pcks_thoidiem DESC
       LIMIT 1
     ) p ON TRUE
     ORDER BY n.ndv_ten ASC
     LIMIT 1000`
  );
  return rows.map((row) => ({
    ...row,
    is_leaf: row.so_con === 0,
    pcks_phantram_hien_hanh: row.pcks_phantram,
    pcks_thoidiem_hien_hanh: row.pcks_thoidiem,
  }));
}

async function listPhuongThucThanhToan(client = db) {
  const { rows } = await client.query(
    `SELECT pttt_ma, pttt_ten FROM phuongthucthanhtoan ORDER BY pttt_ma ASC LIMIT 50`
  );
  return rows;
}

async function listTrangThaiDon(client = db) {
  const { rows } = await client.query(
    `SELECT ttd_ma, ttd_ten, ttd_mota FROM trangthaidon ORDER BY ttd_ma ASC LIMIT 20`
  );
  return rows;
}

async function listTrangThaiDuyet(client = db) {
  const { rows } = await client.query(
    `SELECT ttduyet_ma, ttduyet_ten FROM trangthaiduyet ORDER BY ttduyet_ma ASC LIMIT 20`
  );
  return rows;
}

module.exports = {
  listTinh,
  listXaByTinh,
  findXaByMa,
  listNganHang,
  findNganHangByMa,
  listDoiTuongVe,
  listLoaiDichVu,
  listLoaiDiemThamQuan,
  listNganhDichVu,
  listPhuongThucThanhToan,
  listTrangThaiDon,
  listTrangThaiDuyet,
};
