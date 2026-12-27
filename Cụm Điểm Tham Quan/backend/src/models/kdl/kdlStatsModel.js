const db = require('../../config/db');
const { KDL_RATINGS } = require('../common/ratingSyncModel');

const rows = async (sql, params = []) => (await db.query(sql, params)).rows;

const LATEST = `
  SELECT DISTINCT ON (hd_kdl_ma, kdl_ma) hd_kdl_ma, kdl_ma, ttd_ma, cttt_hdkdl_kdl_thoidiem
  FROM chitiettrangthai_hdkdl_theokdl
  ORDER BY hd_kdl_ma, kdl_ma, cttt_hdkdl_kdl_thoidiem DESC`;

const ORDERS = `
  SELECT s.hd_kdl_ma, s.kdl_ma, s.pttps_ma, h.lt_ma, l.ttd_ma,
         l.cttt_hdkdl_kdl_thoidiem AS thoidiem,
         s.hdtkdl_tongtienthanhtoan, s.hdtkdl_tongtiendichvu, s.hdtkdl_tongtiendiemthamquan,
         s.hdtkdl_tongtienchieckhaudv, s.hdtkdl_tongtienchieckhaudtq,
         s.hdtkdl_tongtiengiamkdl, s.hdtkdl_tongtiengiamsan, s.hdtkdl_tienkdlthucnhan,
         COALESCE((SELECT SUM(ht.ht_kdl_sotienhoan) FROM hoantien_kdl ht
            WHERE ht.hd_kdl_ma = s.hd_kdl_ma AND ht.kdl_ma = s.kdl_ma
              AND ht.ycxlsc_kdl_ma IS NOT NULL AND ht.ht_kdl_trangthaihoantien = TRUE), 0) AS hoan_su_co
  FROM hoadonkdltheokdl s
  JOIN hoadonkhudulich h ON h.hd_kdl_ma = s.hd_kdl_ma
  JOIN (${LATEST}) l ON l.hd_kdl_ma = s.hd_kdl_ma AND l.kdl_ma = s.kdl_ma`;

const WHERE = `WHERE o.kdl_ma = $1
  AND ($2::date IS NULL OR o.thoidiem >= $2::date)
  AND ($3::date IS NULL OR o.thoidiem < $3::date + INTERVAL '1 day')`;
const PAID = "AND o.ttd_ma IN ('DA_THANH_TOAN', 'HOAN_THANH')";
const LTS = (extra = '') => `IN (SELECT o.lt_ma FROM (${ORDERS}) o ${WHERE} ${extra})`;

const kdlInfo = async (kdlMa) => (await rows(
  'SELECT kdl_ma, kdl_ten, kdl_danhgia, kdl_theodoi FROM khudulich WHERE kdl_ma = $1', [kdlMa]))[0] || null;

const orderKpi = async (kdlMa, tu, den) => (await rows(`SELECT
    COUNT(*)::int AS tong_don,
    COUNT(*) FILTER (WHERE o.ttd_ma = 'HOAN_THANH')::int AS hoan_thanh,
    COUNT(*) FILTER (WHERE o.ttd_ma = 'DA_THANH_TOAN')::int AS da_thanh_toan,
    COUNT(*) FILTER (WHERE o.ttd_ma = 'DA_HUY')::int AS da_huy,
    COALESCE(SUM(o.hdtkdl_tongtienthanhtoan) FILTER (WHERE o.ttd_ma IN ('DA_THANH_TOAN','HOAN_THANH')), 0) AS gmv,
    COALESCE(SUM(o.hdtkdl_tongtiendichvu + o.hdtkdl_tongtiendiemthamquan) FILTER (WHERE o.ttd_ma IN ('DA_THANH_TOAN','HOAN_THANH')), 0) AS goc,
    COALESCE(SUM(o.hdtkdl_tongtienchieckhaudv + o.hdtkdl_tongtienchieckhaudtq) FILTER (WHERE o.ttd_ma IN ('DA_THANH_TOAN','HOAN_THANH')), 0) AS phi_san,
    COALESCE(SUM(o.hdtkdl_tongtiengiamkdl) FILTER (WHERE o.ttd_ma IN ('DA_THANH_TOAN','HOAN_THANH')), 0) AS giam_kdl,
    COALESCE(SUM(o.hdtkdl_tongtiengiamsan) FILTER (WHERE o.ttd_ma IN ('DA_THANH_TOAN','HOAN_THANH')), 0) AS giam_san,
    COALESCE(SUM(GREATEST(0, o.hdtkdl_tienkdlthucnhan - o.hoan_su_co)) FILTER (WHERE o.ttd_ma IN ('DA_THANH_TOAN','HOAN_THANH')), 0) AS thuc_nhan
  FROM (${ORDERS}) o ${WHERE}`, [kdlMa, tu, den]))[0];

const ratingDistribution = (kdlMa) => rows(
  `SELECT r.sao::int AS sao, COUNT(*)::int AS so_luong FROM (${KDL_RATINGS}) r GROUP BY r.sao ORDER BY r.sao`, [kdlMa]);

const ticketKpi = async (kdlMa, tu, den) => (await rows(`SELECT
    COUNT(*)::int AS tong_ve, COUNT(x.ck)::int AS da_checkin FROM (
    SELECT v.ve_dv_kdl_thoidiemcheckin AS ck FROM ve_dv_kdl v
      JOIN dichvu_kdl dv ON dv.dvkdl_ma = v.dvkdl_ma
      JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = dv.dmdvkdl_ma
     WHERE dm.kdl_ma = $1 AND v.lt_ma ${LTS(PAID)}
    UNION ALL
    SELECT v.ve_dtq_kdl_thoidiemcheckin FROM ve_dtq_kdl v
      JOIN diem_tham_quan dtq ON dtq.dtq_ma = v.dtq_ma
      JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = dtq.dmdtq_ma
     WHERE dm.kdl_ma = $1 AND v.lt_ma ${LTS(PAID)}) x`, [kdlMa, tu, den]))[0];

const outstanding = async (kdlMa) => (await rows(`SELECT
    (SELECT COALESCE(SUM(o.hdtkdl_tongtienchieckhaudv + o.hdtkdl_tongtienchieckhaudtq), 0)
       FROM (${ORDERS}) o WHERE o.kdl_ma = $1 AND o.pttps_ma IS NULL ${PAID}) AS phi_chua_tat_toan,
    (SELECT COALESCE(SUM(p.pttg_tongtien), 0) FROM phieutrogiagiamgiasan p
      WHERE p.kdl_ma = $1 AND p.pttg_trangthai = FALSE) AS tro_gia_cho_nhan`, [kdlMa]))[0];

const trend = (kdlMa, tu, den, donVi) => rows(`SELECT
    to_char(date_trunc($4, o.thoidiem), 'YYYY-MM-DD') AS ky,
    COUNT(*)::int AS so_don,
    COALESCE(SUM(o.hdtkdl_tongtienthanhtoan) FILTER (WHERE o.ttd_ma IN ('DA_THANH_TOAN','HOAN_THANH')), 0) AS gmv,
    COALESCE(SUM(o.hdtkdl_tongtienchieckhaudv + o.hdtkdl_tongtienchieckhaudtq) FILTER (WHERE o.ttd_ma IN ('DA_THANH_TOAN','HOAN_THANH')), 0) AS phi_san
  FROM (${ORDERS}) o ${WHERE} GROUP BY 1 ORDER BY 1`, [kdlMa, tu, den, donVi]);

const TOP = {
  'dich-vu': {
    item: 'dichvu_kdl', key: 'dvkdl_ma', name: 'dvkdl_ten', like: 'dvkdl_luotthich', buy: 'dvkdl_luotmua',
    dm: 'danhmucdv_kdl', dmKey: 'dmdvkdl_ma',
    ct: 'chitietlichtrinh_dvkdl', ctKey: 'dvkdl_ma', ctTien: 'ctlt_dvkdl_thanhtien', ctSl: 'ctlt_dvkdl_soluong',
    dg: 'danhgiakdl', dgSao: 'dgdvkdl_sao',
  },
  'diem-tham-quan': {
    item: 'diem_tham_quan', key: 'dtq_ma', name: 'dtq_ten', like: 'dtq_luotthich', buy: 'dtq_luotmua',
    dm: 'danhmucdiemthamquan', dmKey: 'dmdtq_ma',
    ct: 'chitietlichtrinh_dtq', ctKey: 'dtq_ma', ctTien: 'ctlt_dtq_thanhtien', ctSl: 'ctlt_dtq_soluong',
    dg: 'danhgiadiemthamquan', dgSao: 'dgdtq_sao',
  },
};

const topProducts = (kdlMa, tu, den, loai) => {
  const c = TOP[loai];
  return rows(`SELECT i.${c.key} AS ma, i.${c.name} AS ten, i.${c.like} AS luot_thich, i.${c.buy} AS luot_mua,
      COALESCE(SUM(ct.${c.ctTien}), 0) AS doanh_thu, COALESCE(SUM(ct.${c.ctSl}), 0) AS so_ve,
      (SELECT ROUND(AVG(dg.${c.dgSao})::numeric, 2) FROM ${c.dg} dg WHERE dg.${c.ctKey} = i.${c.key}) AS sao
    FROM ${c.item} i
    JOIN ${c.dm} dm ON dm.${c.dmKey} = i.${c.dmKey}
    LEFT JOIN ${c.ct} ct ON ct.${c.ctKey} = i.${c.key} AND ct.lt_ma ${LTS(PAID)}
   WHERE dm.kdl_ma = $1 GROUP BY i.${c.key}, i.${c.name}, i.${c.like}, i.${c.buy}
   HAVING COALESCE(SUM(ct.${c.ctTien}), 0) > 0
   ORDER BY doanh_thu DESC, so_ve DESC LIMIT 5`, [kdlMa, tu, den]);
};

const weakProducts = async (kdlMa) => {
  const [dv, dtq] = await Promise.all([
    rows(`SELECT 'dich-vu' AS loai, i.dvkdl_ma AS ma, i.dvkdl_ten AS ten,
        (SELECT COUNT(*)::int FROM danhgiakdl dg WHERE dg.dvkdl_ma = i.dvkdl_ma) AS so_danh_gia,
        (SELECT ROUND(AVG(dg.dgdvkdl_sao)::numeric, 2) FROM danhgiakdl dg WHERE dg.dvkdl_ma = i.dvkdl_ma) AS sao
      FROM dichvu_kdl i JOIN danhmucdv_kdl dm ON dm.dmdvkdl_ma = i.dmdvkdl_ma WHERE dm.kdl_ma = $1`, [kdlMa]),
    rows(`SELECT 'diem-tham-quan' AS loai, i.dtq_ma AS ma, i.dtq_ten AS ten,
        (SELECT COUNT(*)::int FROM danhgiadiemthamquan dg WHERE dg.dtq_ma = i.dtq_ma) AS so_danh_gia,
        (SELECT ROUND(AVG(dg.dgdtq_sao)::numeric, 2) FROM danhgiadiemthamquan dg WHERE dg.dtq_ma = i.dtq_ma) AS sao
      FROM diem_tham_quan i JOIN danhmucdiemthamquan dm ON dm.dmdtq_ma = i.dmdtq_ma WHERE dm.kdl_ma = $1`, [kdlMa]),
  ]);
  return [...dv, ...dtq].filter((r) => Number(r.so_danh_gia) > 0 && Number(r.sao) < 3)
    .sort((a, b) => Number(a.sao) - Number(b.sao)).slice(0, 8);
};

module.exports = {
  kdlInfo, orderKpi, ratingDistribution, ticketKpi, outstanding, trend, topProducts, weakProducts,
};
