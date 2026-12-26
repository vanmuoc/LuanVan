const { throwIfErrors, optStr, reqStr } = require('./rules');

const MONEY_RE = /^\d+(\.\d{1,2})?$/;

function moneyRequired(val, field, label, errors) {
  const raw = String(val ?? '').trim();
  if (!raw) {
    errors.push({ field, message: `${label} không được để trống` });
    return null;
  }
  if (!MONEY_RE.test(raw) || !/[1-9]/.test(raw)) {
    errors.push({ field, message: `${label} phải là số tiền lớn hơn 0` });
    return null;
  }
  return raw;
}

/** KH gửi yêu cầu xử lý sự cố kèm tài khoản nhận hoàn + tối thiểu 1 ảnh minh chứng. */
function validateReportIncident(body = {}) {
  const errors = [];
  const hd_token = reqStr(body.hd_token, 'hd_token', 'Hóa đơn', 500, errors);
  const kdl_slug = reqStr(body.kdl_slug, 'kdl_slug', 'Khu du lịch', 500, errors);
  const ycxlsc_kdl_ten = reqStr(body.ycxlsc_kdl_ten, 'ycxlsc_kdl_ten', 'Tiêu đề sự cố', 100, errors);
  const ycxlsc_kdl_mota = optStr(body.ycxlsc_kdl_mota, 'ycxlsc_kdl_mota', 'Mô tả sự cố', 2000, errors);
  const nhg_ma = reqStr(body.nhg_ma, 'nhg_ma', 'Ngân hàng nhận tiền', 50, errors);
  const ttnt_kh_sotaikhoan = reqStr(body.ttnt_kh_sotaikhoan, 'ttnt_kh_sotaikhoan', 'Số tài khoản nhận tiền', 50, errors);
  throwIfErrors(errors);
  return { hd_token, kdl_slug, ycxlsc_kdl_ten, ycxlsc_kdl_mota, nhg_ma, ttnt_kh_sotaikhoan };
}

/** SAN duyệt / từ chối sự cố. Duyệt thì phải có mức tiền hoàn > 0. */
function validateIncidentDecision(body = {}) {
  const errors = [];
  const raw = body.chap_nhan;
  const chap_nhan = raw === true || raw === 'true' || raw === 1 || raw === '1';
  if (raw === undefined || raw === null || raw === '') {
    errors.push({ field: 'chap_nhan', message: 'Vui lòng chọn duyệt hoặc từ chối sự cố' });
  }
  const so_tien_hoan = chap_nhan ? moneyRequired(body.so_tien_hoan, 'so_tien_hoan', 'Số tiền hoàn', errors) : null;
  const nhg_ma = optStr(body.nhg_ma, 'nhg_ma', 'Ngân hàng nhận tiền', 50, errors);
  const ttnt_kh_sotaikhoan = optStr(body.ttnt_kh_sotaikhoan, 'ttnt_kh_sotaikhoan', 'Số tài khoản nhận tiền', 50, errors);
  if (Boolean(nhg_ma) !== Boolean(ttnt_kh_sotaikhoan)) {
    errors.push({ field: 'ttnt_kh_sotaikhoan', message: 'Vui lòng chọn đầy đủ ngân hàng và số tài khoản nhận tiền' });
  }
  const ghi_chu = optStr(body.ghi_chu, 'ghi_chu', 'Ghi chú xử lý', 2000, errors);
  throwIfErrors(errors);
  return { chap_nhan, so_tien_hoan, nhg_ma, ttnt_kh_sotaikhoan, ghi_chu };
}

/** KDL / SAN lưu ảnh biên lai đã chuyển tiền (ảnh do multer gắn riêng). */
function validateRefundProof(body = {}) {
  const errors = [];
  const ht_kdl_hinhanh = reqStr(body.ht_kdl_hinhanh, 'ht_kdl_hinhanh', 'Ảnh minh chứng chuyển tiền', 500, errors);
  const ht_kdl_ghichuchuyen = optStr(body.ht_kdl_ghichuchuyen, 'ht_kdl_ghichuchuyen', 'Ghi chú chuyển tiền', 1000, errors);
  throwIfErrors(errors);
  return { ht_kdl_hinhanh, ht_kdl_ghichuchuyen };
}

/** KH khiếu nại chưa nhận được tiền: bắt buộc nhập lý do. */
function validateRefundDispute(body = {}) {
  const errors = [];
  const ly_do = reqStr(body.ly_do, 'ly_do', 'Lý do khiếu nại', 2000, errors);
  throwIfErrors(errors);
  return { ly_do };
}

/** SAN phân xử khiếu nại: chốt đã hoàn tiền hoặc yêu cầu chuyển lại kèm lý do. */
function validateDisputeResolution(body = {}) {
  const errors = [];
  const ket_luan = String(body.ket_luan || '').trim().toUpperCase();
  if (!['CHAP_NHAN', 'YEU_CAU_CHUYEN_LAI'].includes(ket_luan)) {
    errors.push({ field: 'ket_luan', message: 'Kết luận phân xử không hợp lệ' });
  }
  const ghi_chu = optStr(body.ghi_chu, 'ghi_chu', 'Ghi chú phân xử', 2000, errors);
  if (ket_luan === 'YEU_CAU_CHUYEN_LAI' && !ghi_chu) {
    errors.push({ field: 'ghi_chu', message: 'Vui lòng nhập lý do yêu cầu KDL chuyển lại' });
  }
  throwIfErrors(errors);
  return { ket_luan, ghi_chu };
}

module.exports = {
  validateReportIncident,
  validateIncidentDecision,
  validateRefundProof,
  validateRefundDispute,
  validateDisputeResolution,
};
