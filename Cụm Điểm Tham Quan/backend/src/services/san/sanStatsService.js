const model = require('../../models/san/sanStatsModel');
const { parseStatsQuery } = require('../../validators/common/statsValidator');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');

const num = (value) => Number(value || 0);
const money = (value) => Math.round(num(value) * 100) / 100;
const pct = (part, total) => (num(total) > 0 ? Math.round((num(part) / num(total)) * 10000) / 100 : 0);

function periodLabel(ky, nhomTheo) {
  const [y, m, d] = String(ky).split('-');
  if (nhomTheo === 'nam') return y;
  if (nhomTheo === 'thang') return `${m}/${y}`;
  if (nhomTheo === 'quy') return `Q${Math.floor((Number(m) - 1) / 3) + 1}/${y}`;
  return `${d}/${m}`;
}

function mapProduct(row, loai) {
  return {
    loai,
    [loai === 'dich-vu' ? 'dvkdl_slug' : 'dtq_slug']: encodeEntitySlug(row.ten, row.ma),
    ten: row.ten,
    doanh_thu: money(row.doanh_thu),
    so_ve: num(row.so_ve),
    luot_thich: num(row.luot_thich),
    sao: row.sao === null || row.sao === undefined ? null : num(row.sao),
  };
}

const CANH_BAO_SAO = 3;
const TY_LE_HUY = 30;

function reasonsOf(row) {
  const reasons = [];
  if (num(row.kdl_danhgia) > 0 && num(row.kdl_danhgia) < CANH_BAO_SAO) {
    reasons.push(`Điểm sao trung bình ${num(row.kdl_danhgia).toFixed(2)} < ${CANH_BAO_SAO}`);
  }
  if (num(row.so_su_co) > 0) reasons.push(`${num(row.so_su_co)} sự cố đã ghi nhận`);
  if (pct(row.so_huy, row.so_don) >= TY_LE_HUY) {
    reasons.push(`Tỷ lệ hủy đơn ${pct(row.so_huy, row.so_don)}%`);
  }
  return reasons;
}

/** [SAN-14] Dashboard toàn sàn: GMV, hoa hồng, trợ giá, xếp hạng và cảnh báo chất lượng. */
async function dashboard(query = {}) {
  const f = parseStatsQuery(query);
  const [kpi, settle, counters, trendRows, tops, topDv, topDtq, health, badProducts] = await Promise.all([
    model.kpi(f.tu_ngay, f.den_ngay),
    model.settlement(),
    model.counts(),
    model.trend(f.tu_ngay, f.den_ngay, f.don_vi),
    model.topKdl(f.tu_ngay, f.den_ngay),
    model.topProducts(f.tu_ngay, f.den_ngay, 'dichvu'),
    model.topProducts(f.tu_ngay, f.den_ngay, 'dtq'),
    model.kdlHealth(f.tu_ngay, f.den_ngay),
    model.productHealth(),
  ]);

  const canhBao = health
    .map((row) => ({ row, ly_do: reasonsOf(row) }))
    .filter((item) => item.ly_do.length > 0)
    .map(({ row, ly_do }) => ({
      loai: 'khu-du-lich',
      kdl_slug: encodeEntitySlug(row.kdl_ten, row.kdl_ma),
      ten: row.kdl_ten,
      sao: num(row.kdl_danhgia),
      so_su_co: num(row.so_su_co),
      ty_le_huy: pct(row.so_huy, row.so_don),
      ly_do,
    }));

  return {
    bo_loc: { tu_ngay: f.tu_ngay, den_ngay: f.den_ngay, nhom_theo: f.nhom_theo },
    kpi: {
      gmv: money(kpi.gmv),
      hoa_hong: money(kpi.hoa_hong),
      tro_gia_san: money(kpi.tro_gia_san),
      so_don: num(kpi.so_don),
      da_thu: money(settle.da_thu),
      cong_no: money(settle.cong_no),
      tro_gia_da_quyet_toan: money(settle.tro_gia_da_quyet_toan),
      tro_gia_cho_quyet_toan: money(settle.tro_gia_cho_quyet_toan),
      so_kdl: num(counters.so_kdl),
      so_kh: num(counters.so_kh),
      so_dv: num(counters.so_dv),
      so_dtq: num(counters.so_dtq),
    },
    xu_huong: trendRows.map((row) => ({
      ky: row.ky,
      nhan: periodLabel(row.ky, f.nhom_theo),
      so_don: num(row.so_don),
      gmv: money(row.gmv),
      hoa_hong: money(row.hoa_hong),
    })),
    top_kdl: tops.map((row) => ({
      kdl_slug: encodeEntitySlug(row.kdl_ten, row.kdl_ma),
      ten: row.kdl_ten,
      doanh_thu: money(row.doanh_thu),
      hoa_hong: money(row.hoa_hong),
      so_don: num(row.so_don),
      theo_doi: num(row.kdl_theodoi),
      sao: num(row.kdl_danhgia),
    })),
    top_dich_vu: topDv.map((row) => mapProduct(row, 'dich-vu')),
    top_diem_tham_quan: topDtq.map((row) => mapProduct(row, 'diem-tham-quan')),
    canh_bao: canhBao,
    san_pham_yeu: badProducts.map((row) => ({
      loai: row.loai,
      [row.loai === 'dich-vu' ? 'dvkdl_slug' : 'dtq_slug']: encodeEntitySlug(row.ten, row.ma),
      ten: row.ten,
      sao: num(row.sao),
      so_danh_gia: num(row.so_danh_gia),
    })),
  };
}

module.exports = { dashboard };
