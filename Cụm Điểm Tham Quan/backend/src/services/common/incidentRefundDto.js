const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { toCents, fromCents } = require('../../shared/utils/money');

const SEVENTY_TWO_HOURS_MS = 72 * 60 * 60 * 1000;

function refundToken(ma) {
  return encodeEntitySlug('hoan-tien', ma);
}

function incidentToken(ma) {
  return encodeEntitySlug('su-co', ma);
}

function orderToken(ma) {
  return ma ? encodeEntitySlug('don-hang', ma) : null;
}

function conLaiText(row) {
  if (row.hdtkdl_tongtienthanhtoan === undefined || row.hdtkdl_tongtienthanhtoan === null) return null;
  try {
    const left = toCents(row.hdtkdl_tongtienthanhtoan) - toCents(row.da_hoan || '0');
    return fromCents(left > 0n ? left : 0n);
  } catch (_) {
    return null;
  }
}

/** Chuẩn hóa 1 dòng `hoantien_kdl` thành DTO cho UI (ẩn toàn bộ mã nội bộ). */
function mapRefund(row) {
  const deadline = row.ht_kdl_thoidiemchuyen
    ? new Date(new Date(row.ht_kdl_thoidiemchuyen).getTime() + SEVENTY_TWO_HOURS_MS).toISOString()
    : null;
  return {
    ht_token: refundToken(row.ht_kdl_ma),
    ht_kdl_ten: row.ht_kdl_ten,
    ht_kdl_mota: row.ht_kdl_mota,
    so_tien: row.ht_kdl_sotienhoan,
    trang_thai: row.ht_kdl_trangthai,
    da_hoan_tien: Boolean(row.ht_kdl_trangthaihoantien),
    nguoi_chuyen: row.ht_kdl_nguoichuyen,
    hinh_anh: row.ht_kdl_hinhanh,
    ghi_chu_chuyen: row.ht_kdl_ghichuchuyen,
    thoidiem_lap: row.ht_kdl_thoidiemlap,
    thoidiem_chuyen: row.ht_kdl_thoidiemchuyen,
    thoidiem_hoan_tien: row.ht_kdl_thoidiemhoantien,
    ly_do_khieu_nai: row.ht_kdl_lydokhieunai,
    han_xac_nhan: deadline,
    la_su_co: Boolean(row.ycxlsc_kdl_ma),
    ngan_hang: {
      ten: row.nhg_ten || null,
      logo: row.nhg_logo || null,
      bin: row.nhg_bin || null,
      so_tai_khoan: row.ttnt_kh_sotaikhoan,
      ten_chu_tk: row.ttnt_kh_tenchutaikhoan || null,
    },
    kdl_ten: row.kdl_ten || null,
    kdl_slug: row.kdl_ma ? encodeEntitySlug(row.kdl_ten, row.kdl_ma) : null,
    hd_token: orderToken(row.hd_kdl_ma),
    kh_ten: row.kh_ten || null,
    kh_sdt: row.kh_sdt || null,
  };
}

/** Chuẩn hóa 1 dòng yêu cầu sự cố (kèm mảng minh chứng nếu có). */
function mapIncident(row) {
  const proofs = Array.isArray(row.minh_chung) ? row.minh_chung : [];
  return {
    su_co_token: incidentToken(row.ycxlsc_kdl_ma),
    tieu_de: row.ycxlsc_kdl_ten,
    mo_ta: row.ycxlsc_kdl_mota,
    thoidiem_lap: row.ycxlsc_kdl_thoidiemlap,
    da_xu_ly: Boolean(row.ycxlsc_kdl_trangthaixuly),
    thoidiem_xu_ly: row.ycxlsc_kdl_thoidiemxuly,
    trang_thai_don: row.trangthai || null,
    kdl_ten: row.kdl_ten || null,
    kdl_slug: row.kdl_ma ? encodeEntitySlug(row.kdl_ten, row.kdl_ma) : null,
    hd_token: orderToken(row.hd_kdl_ma),
    kh_ten: row.kh_ten || null,
    kh_sdt: row.kh_sdt || null,
    lt_ten: row.lt_ten || null,
    minh_chung: proofs,
    so_minh_chung: proofs.length || Number(row.so_minh_chung || 0),
    da_hoan: row.da_hoan || '0',
    da_thanh_toan: row.hdtkdl_tongtienthanhtoan ?? null,
    con_lai: conLaiText(row),
  };
}

/** Tài khoản nhận tiền hoàn của khách (đã kèm tên/logo/BIN ngân hàng). */
function mapPayee(account) {
  return {
    nhg_ma: account.nhg_ma,
    ten: account.nhg_ten,
    logo: account.nhg_logo,
    bin: account.nhg_bin,
    so_tai_khoan: account.ttnt_kh_sotaikhoan,
    ten_chu_tk: account.ttnt_kh_tenchutaikhoan,
    mac_dinh: Boolean(account.ttnt_kh_macdinh),
  };
}

function groupByKdl(rows) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.kdl_ma)) map.set(row.kdl_ma, []);
    map.get(row.kdl_ma).push(row);
  }
  return map;
}

module.exports = { refundToken, incidentToken, mapRefund, mapIncident, mapPayee, groupByKdl };
