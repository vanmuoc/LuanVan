const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { toCents, fromCents } = require('../../shared/utils/money');

function feeTotal(row) {
  if (row.trangthai === 'DA_HUY') {
    // Đơn hủy đã thanh toán: 5A giữ cột chiết khấu gốc, phí sàn chỉ tính trên phí hủy.
    const feeCk = toCents(row.hdtkdl_tongtienphuphi) - toCents(row.hdtkdl_tienkdlthucnhan);
    return fromCents(feeCk > 0n ? feeCk : 0n);
  }
  return fromCents(toCents(row.hdtkdl_tongtienchieckhaudv) + toCents(row.hdtkdl_tongtienchieckhaudtq));
}

function orderToken(row) {
  return encodeEntitySlug(row.lt_ten, row.hd_kdl_ma);
}

function bankInfo(row, soTaiKhoan) {
  return {
    ten: row.nhg_ten || null,
    bin: row.nhg_bin || null,
    so_tai_khoan: soTaiKhoan || null,
    ten_chu_tk: row.ten_chu_tk || null,
  };
}

/** Phần đơn đủ điều kiện KDL tất toán phí chiết khấu Sàn. */
function mapFeeRow(row) {
  const laDonHuy = row.trangthai === 'DA_HUY';
  return {
    hd_token: orderToken(row),
    ma_doi_soat: row.hdtkdl_madoisoat,
    lt_ten: row.lt_ten,
    kh_ten: row.kh_ten,
    thoidiem_lap: row.hd_kdl_thoidiemlap,
    trang_thai: row.trangthai,
    thoidiem_trang_thai: row.thoidiem_trangthai,
    chiet_khau_dv: laDonHuy ? '0.00' : row.hdtkdl_tongtienchieckhaudv,
    chiet_khau_dtq: laDonHuy ? '0.00' : row.hdtkdl_tongtienchieckhaudtq,
    phu_phi: row.hdtkdl_tongtienphuphi,
    phi_san: feeTotal(row),
  };
}

/** Phần đơn đủ điều kiện Sàn trả trợ giá giảm giá Sàn cho KDL. */
function mapSubsidyRow(row) {
  return {
    hd_token: orderToken(row),
    ma_doi_soat: row.hdtkdl_madoisoat,
    lt_ten: row.lt_ten,
    kh_ten: row.kh_ten,
    thoidiem_lap: row.hd_kdl_thoidiemlap,
    trang_thai: row.trangthai,
    giam_san: row.hdtkdl_tongtiengiamsan,
  };
}

/** Phiếu tất toán phí sàn (pttps_ma là mã nội dung VietQR SePay được phép hiển thị). */
function mapFeeTicket(row) {
  return {
    pttps_ma: row.pttps_ma,
    thoidiem_tao: row.pttps_thoidiemtao,
    tong_tien: row.pttps_tongtien,
    da_thanh_toan: Boolean(row.pttps_trangthai),
    thoidiem_thanh_toan: row.pttps_thoidiemthanhtoan,
    ghi_chu: row.pttps_ghichu,
    so_don: Number(row.so_don) || 0,
    kdl_slug: row.kdl_ma ? encodeEntitySlug(row.kdl_ten, row.kdl_ma) : null,
    kdl_ten: row.kdl_ten || null,
    ngan_hang: bankInfo(row, row.ttnt_stmdtdl_sotaikhoan),
  };
}

/** Phiếu trợ giá giảm giá Sàn (pttg_ma là mã nội dung VietQR SePay được phép hiển thị). */
function mapSubsidyTicket(row) {
  return {
    pttg_ma: row.pttg_ma,
    thoidiem_tao: row.pttg_thoidiemtao,
    tong_tien: row.pttg_tongtien,
    da_thanh_toan: Boolean(row.pttg_trangthai),
    thoidiem_thanh_toan: row.pttg_thoidiemthanhtoan,
    ghi_chu: row.pttg_ghichu,
    so_don: Number(row.so_don) || 0,
    kdl_slug: row.kdl_ma ? encodeEntitySlug(row.kdl_ten, row.kdl_ma) : null,
    kdl_ten: row.kdl_ten || null,
    ngan_hang: bankInfo(row, row.ttnt_kdl_sotaikhoan),
  };
}

function mapKdlOption(row) {
  return { kdl_token: encodeEntitySlug(row.kdl_ten, row.kdl_ma), kdl_ten: row.kdl_ten };
}

module.exports = {
  feeTotal, mapFeeRow, mapSubsidyRow, mapFeeTicket, mapSubsidyTicket, mapKdlOption,
};
