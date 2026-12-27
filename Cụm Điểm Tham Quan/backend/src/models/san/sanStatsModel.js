const db = require('../../config/db');

const rows = async (sql, params = []) => (await db.query(sql, params)).rows;

const LATEST = `
  SELECT DISTINCT ON (hd_kdl_ma, kdl_ma) hd_kdl_ma, kdl_ma, ttd_ma, cttt_hdkdl_kdl_thoidiem
  FROM chitiettrangthai_hdkdl_theokdl
  ORDER BY hd_kdl_ma, kdl_ma, cttt_hdkdl_kdl_thoidiem DESC`;

const ORDERS = `
  SELECT s.hd_kdl_ma, s.kdl_ma, s.pttps_ma, h.lt_ma, s.hdtkdl_tongtienthanhtoan,
         s.hdtkdl_tongtienchieckhaudv, s.hdtkdl_tongtienchieckhaudtq, s.hdtkdl_tongtiengiamsan,
         l.ttd_ma, l.cttt_hdkdl_kdl_thoidiem AS thoidiem
  FROM hoadonkdltheokdl s
  JOIN hoadonkhudulich h ON h.hd_kdl_ma = s.hd_kdl_ma
  JOIN (${LATEST}) l ON l.hd_kdl_ma = s.hd_kdl_ma AND l.kdl_ma = s.kdl_ma`;

const PAID = "o.ttd_ma IN ('DA_THANH_TOAN', 'HOAN_THANH')";
const RANGE = `($1::date IS NULL OR o.thoidiem >= $1::date)
  AND ($2::date IS NULL OR o.thoidiem < $2::date + INTERVAL '1 day')`;
const PAID_LTS = `IN (SELECT o.lt_ma FROM (${ORDERS}) o WHERE ${PAID} AND ${RANGE})`;

const kpi = async (tu, den) => (await rows(`SELECT
    COUNT(*) FILTER (WHERE ${PAID})::int AS so_don,
    COALESCE(SUM(o.hdtkdl_tongtienthanhtoan) FILTER (WHERE ${PAID}), 0) AS gmv,
    COALESCE(SUM(o.hdtkdl_tongtienchieckhaudv + o.hdtkdl_tongtienchieckhaudtq) FILTER (WHERE ${PAID}), 0) AS hoa_hong,
    COALESCE(SUM(o.hdtkdl_tongtiengiamsan) FILTER (WHERE ${PAID}), 0) AS tro_gia_san
  FROM (${ORDERS}) o WHERE ${RANGE}`, [tu, den]))[0];

const settlement = async () => (await rows(`SELECT
    (SELECT COALESCE(SUM(p.pttps_tongtien), 0) FROM phieutattoanphisan p WHERE p.pttps_trangthai = TRUE) AS da_thu,
    (SELECT COALESCE(SUM(o.hdtkdl_tongtienchieckhaudv + o.hdtkdl_tongtienchieckhaudtq), 0)
       FROM (${ORDERS}) o WHERE o.pttps_ma IS NULL AND ${PAID}) AS cong_no,
    (SELECT COALESCE(SUM(p.pttg_tongtien), 0) FROM phieutrogiagiamgiasan p WHERE p.pttg_trangthai = TRUE) AS tro_gia_da_quyet_toan,
    (SELECT COALESCE(SUM(p.pttg_tongtien), 0) FROM phieutrogiagiamgiasan p WHERE p.pttg_trangthai = FALSE) AS tro_gia_cho_quyet_toan`))[0];

const counts = async () => (await rows(`SELECT
    (SELECT COUNT(*)::int FROM khudulich) AS so_kdl,
    (SELECT COUNT(*)::int FROM khachhang) AS so_kh,
    (SELECT COUNT(*)::int FROM (SELECT DISTINCT ON (dvkdl_ma) dvkdl_ma, ttduyet_ma FROM chitiet_tt_duyet_dvkdl
      ORDER BY dvkdl_ma, ct_tt_duyet_dvkdl_thoidiem DESC) d WHERE d.ttduyet_ma = 'DA_DUYET') AS so_dv,
    (SELECT COUNT(*)::int FROM (SELECT DISTINCT ON (dtq_ma) dtq_ma, ttduyet_ma FROM chitiet_ttd_dtq
      ORDER BY dtq_ma, ctd_dtq_thoidiem DESC) d WHERE d.ttduyet_ma = 'DA_DUYET') AS so_dtq`))[0];

const trend = (tu, den, donVi) => rows(`SELECT
    to_char(date_trunc($3, o.thoidiem), 'YYYY-MM-DD') AS ky,
    COUNT(*) FILTER (WHERE ${PAID})::int AS so_don,
    COALESCE(SUM(o.hdtkdl_tongtienthanhtoan) FILTER (WHERE ${PAID}), 0) AS gmv,
    COALESCE(SUM(o.hdtkdl_tongtienchieckhaudv + o.hdtkdl_tongtienchieckhaudtq) FILTER (WHERE ${PAID}), 0) AS hoa_hong
  FROM (${ORDERS}) o WHERE ${RANGE} GROUP BY 1 ORDER BY 1`, [tu, den, donVi]);

const topKdl = (tu, den) => rows(`SELECT k.kdl_ma, k.kdl_ten, k.kdl_danhgia, k.kdl_theodoi,
    COALESCE(SUM(o.hdtkdl_tongtienthanhtoan) FILTER (WHERE ${PAID}), 0) AS doanh_thu,
    COUNT(o.hd_kdl_ma) FILTER (WHERE ${PAID})::int AS so_don,
    COALESCE(SUM(o.hdtkdl_tongtienchieckhaudv + o.hdtkdl_tongtienchieckhaudtq) FILTER (WHERE ${PAID}), 0) AS hoa_hong
  FROM khudulich k
  LEFT JOIN (${ORDERS}) o ON o.kdl_ma = k.kdl_ma AND ${RANGE}
  GROUP BY k.kdl_ma, k.kdl_ten, k.kdl_danhgia, k.kdl_theodoi
  HAVING COALESCE(SUM(o.hdtkdl_tongtienthanhtoan) FILTER (WHERE ${PAID}), 0) > 0
  ORDER BY doanh_thu DESC, so_don DESC LIMIT 5`, [tu, den]);

const TOP = {
  dichvu: {
    item: 'dichvu_kdl', key: 'dvkdl_ma', name: 'dvkdl_ten', like: 'dvkdl_luotthich', buy: 'dvkdl_luotmua',
    ct: 'chitietlichtrinh_dvkdl', ctTien: 'ctlt_dvkdl_thanhtien', ctSl: 'ctlt_dvkdl_soluong',
    dg: 'danhgiakdl', dgSao: 'dgdvkdl_sao',
  },
  dtq: {
    item: 'diem_tham_quan', key: 'dtq_ma', name: 'dtq_ten', like: 'dtq_luotthich', buy: 'dtq_luotmua',
    ct: 'chitietlichtrinh_dtq', ctTien: 'ctlt_dtq_thanhtien', ctSl: 'ctlt_dtq_soluong',
    dg: 'danhgiadiemthamquan', dgSao: 'dgdtq_sao',
  },
};

const topProducts = (tu, den, kind) => {
  const c = TOP[kind];
  return rows(`SELECT i.${c.key} AS ma, i.${c.name} AS ten, i.${c.like} AS luot_thich,
      COALESCE(SUM(ct.${c.ctTien}), 0) AS doanh_thu, COALESCE(SUM(ct.${c.ctSl}), 0) AS so_ve,
      (SELECT ROUND(AVG(dg.${c.dgSao})::numeric, 2) FROM ${c.dg} dg WHERE dg.${c.key} = i.${c.key}) AS sao
    FROM ${c.item} i LEFT JOIN ${c.ct} ct ON ct.${c.key} = i.${c.key} AND ct.lt_ma ${PAID_LTS}
    GROUP BY i.${c.key}, i.${c.name}, i.${c.like}
    HAVING COALESCE(SUM(ct.${c.ctTien}), 0) > 0
    ORDER BY doanh_thu DESC, so_ve DESC LIMIT 5`, [tu, den]);
};

const kdlHealth = (tu, den) => rows(`SELECT k.kdl_ma, k.kdl_ten, k.kdl_danhgia,
    (SELECT COUNT(*)::int FROM yeucauxulysuco_dtq y WHERE y.kdl_ma = k.kdl_ma) AS so_su_co,
    COUNT(o.hd_kdl_ma) FILTER (WHERE o.ttd_ma = 'DA_HUY')::int AS so_huy,
    COUNT(o.hd_kdl_ma) FILTER (WHERE o.ttd_ma IN ('DA_THANH_TOAN','HOAN_THANH','DA_HUY'))::int AS so_don
  FROM khudulich k LEFT JOIN (${ORDERS}) o ON o.kdl_ma = k.kdl_ma AND ${RANGE}
  GROUP BY k.kdl_ma, k.kdl_ten, k.kdl_danhgia`, [tu, den]);

const productHealth = async () => {
  const [dv, dtq] = await Promise.all([
    rows(`SELECT 'dich-vu' AS loai, i.dvkdl_ma AS ma, i.dvkdl_ten AS ten,
        COUNT(dg.dgdvkdl_sao)::int AS so_danh_gia, ROUND(AVG(dg.dgdvkdl_sao)::numeric, 2) AS sao
      FROM dichvu_kdl i LEFT JOIN danhgiakdl dg ON dg.dvkdl_ma = i.dvkdl_ma
      GROUP BY i.dvkdl_ma, i.dvkdl_ten HAVING COUNT(dg.dgdvkdl_sao) > 0`),
    rows(`SELECT 'diem-tham-quan' AS loai, i.dtq_ma AS ma, i.dtq_ten AS ten,
        COUNT(dg.dgdtq_sao)::int AS so_danh_gia, ROUND(AVG(dg.dgdtq_sao)::numeric, 2) AS sao
      FROM diem_tham_quan i LEFT JOIN danhgiadiemthamquan dg ON dg.dtq_ma = i.dtq_ma
      GROUP BY i.dtq_ma, i.dtq_ten HAVING COUNT(dg.dgdtq_sao) > 0`),
  ]);
  return [...dv, ...dtq].filter((r) => Number(r.sao) < 3).sort((a, b) => Number(a.sao) - Number(b.sao));
};

module.exports = { kpi, settlement, counts, trend, topKdl, topProducts, kdlHealth, productHealth };
