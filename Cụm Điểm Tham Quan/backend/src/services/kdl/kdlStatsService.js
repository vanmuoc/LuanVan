const model = require('../../models/kdl/kdlStatsModel');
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

function distribution(list) {
  const counts = {};
  list.forEach((row) => { counts[Number(row.sao)] = num(row.so_luong); });
  return [1, 2, 3, 4, 5].map((sao) => ({ sao, so_luong: counts[sao] || 0 }));
}

function mapProduct(row, loai) {
  return {
    [loai === 'dich-vu' ? 'dvkdl_slug' : 'dtq_slug']: encodeEntitySlug(row.ten, row.ma),
    ten: row.ten,
    doanh_thu: money(row.doanh_thu),
    so_ve: num(row.so_ve),
    luot_thich: num(row.luot_thich),
    luot_mua: num(row.luot_mua),
    sao: row.sao === null || row.sao === undefined ? null : num(row.sao),
  };
}

/** [KDL-18] Dashboard thống kê của 1 KDL — luôn lọc theo kdl_ma lấy từ JWT. */
async function dashboard(kdlMa, query = {}) {
  const f = parseStatsQuery(query);
  const [info, kpi, ratingRows, tickets, outstanding, trendRows, topDv, topDtq, weak] = await Promise.all([
    model.kdlInfo(kdlMa),
    model.orderKpi(kdlMa, f.tu_ngay, f.den_ngay),
    model.ratingDistribution(kdlMa),
    model.ticketKpi(kdlMa, f.tu_ngay, f.den_ngay),
    model.outstanding(kdlMa),
    model.trend(kdlMa, f.tu_ngay, f.den_ngay, f.don_vi),
    model.topProducts(kdlMa, f.tu_ngay, f.den_ngay, 'dich-vu'),
    model.topProducts(kdlMa, f.tu_ngay, f.den_ngay, 'diem-tham-quan'),
    model.weakProducts(kdlMa),
  ]);

  return {
    bo_loc: { tu_ngay: f.tu_ngay, den_ngay: f.den_ngay, nhom_theo: f.nhom_theo },
    kdl: info ? { kdl_slug: encodeEntitySlug(info.kdl_ten, info.kdl_ma), ten: info.kdl_ten } : null,
    kpi: {
      don: {
        tong: num(kpi.tong_don),
        hoan_thanh: num(kpi.hoan_thanh),
        da_thanh_toan: num(kpi.da_thanh_toan),
        da_huy: num(kpi.da_huy),
      },
      tien: {
        gmv: money(kpi.gmv),
        goc: money(kpi.goc),
        giam_kdl: money(kpi.giam_kdl),
        tro_gia_san: money(kpi.giam_san),
        phi_san: money(kpi.phi_san),
        thuc_nhan: money(kpi.thuc_nhan),
      },
      ve: {
        tong: num(tickets.tong_ve),
        da_checkin: num(tickets.da_checkin),
        ty_le_checkin: pct(tickets.da_checkin, tickets.tong_ve),
      },
      danh_gia: {
        diem: info ? num(info.kdl_danhgia) : 0,
        phan_bo: distribution(ratingRows),
      },
      theo_doi: info ? num(info.kdl_theodoi) : 0,
      phi_san_chua_tat_toan: money(outstanding.phi_chua_tat_toan),
      tro_gia_cho_nhan: money(outstanding.tro_gia_cho_nhan),
    },
    xu_huong: trendRows.map((row) => ({
      ky: row.ky,
      nhan: periodLabel(row.ky, f.nhom_theo),
      so_don: num(row.so_don),
      gmv: money(row.gmv),
      phi_san: money(row.phi_san),
    })),
    top_dich_vu: topDv.map((row) => mapProduct(row, 'dich-vu')),
    top_diem_tham_quan: topDtq.map((row) => mapProduct(row, 'diem-tham-quan')),
    can_cai_thien: weak.map((row) => ({
      loai: row.loai,
      [row.loai === 'dich-vu' ? 'dvkdl_slug' : 'dtq_slug']: encodeEntitySlug(row.ten, row.ma),
      ten: row.ten,
      sao: num(row.sao),
      so_danh_gia: num(row.so_danh_gia),
    })),
  };
}

module.exports = { dashboard };
