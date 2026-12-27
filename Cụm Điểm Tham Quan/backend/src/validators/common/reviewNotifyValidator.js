const { throwIfErrors, reqStr, optStr } = require('./rules');

const REVIEW_TYPES = new Set(['khu-du-lich', 'dich-vu', 'diem-tham-quan']);
const TOKEN_MAX = 600;

function validateKhReview(body = {}) {
  const errors = [];
  const out = {};
  out.hd_token = reqStr(body.hd_token, 'hd_token', 'Mã hóa đơn', TOKEN_MAX, errors);
  out.kdl_slug = reqStr(body.kdl_slug, 'kdl_slug', 'Khu du lịch', TOKEN_MAX, errors);
  const loai = String(body.loai || '').trim();
  if (!REVIEW_TYPES.has(loai)) errors.push({ field: 'loai', message: 'Loại đánh giá không hợp lệ' });
  out.loai = loai;
  out.slug = loai === 'khu-du-lich'
    ? out.kdl_slug
    : reqStr(body.slug, 'slug', 'Mục đánh giá', TOKEN_MAX, errors);
  const sao = Number(body.sao);
  if (!Number.isInteger(sao) || sao < 1 || sao > 5) {
    errors.push({ field: 'sao', message: 'Số sao đánh giá phải là số nguyên từ 1 đến 5' });
  }
  out.sao = sao;
  out.noidung = optStr(body.noidung, 'noidung', 'Nội dung đánh giá', 2000, errors);
  out.hinhanh = optStr(body.hinhanh, 'hinhanh', 'Hình ảnh', TOKEN_MAX, errors);
  out.video = optStr(body.video, 'video', 'Video', TOKEN_MAX, errors);
  throwIfErrors(errors);
  return out;
}

function validateReviewReply(body = {}) {
  const errors = [];
  const noidungphanhoi = reqStr(body.noidungphanhoi, 'noidungphanhoi', 'Nội dung phản hồi', 2000, errors);
  throwIfErrors(errors);
  return { noidungphanhoi };
}

function baseBroadcast(body = {}) {
  const errors = [];
  const out = {
    tieu_de: reqStr(body.tieu_de, 'tieu_de', 'Tiêu đề thông báo', 100, errors),
    noidung: reqStr(body.noidung, 'noidung', 'Nội dung thông báo', 5000, errors),
  };
  return { out, errors };
}

function validateKdlBroadcast(body = {}) {
  const { out, errors } = baseBroadcast(body);
  const nhom = String(body.nhom || 'tat_ca').trim();
  if (!['tat_ca', '30', '90'].includes(nhom)) {
    errors.push({ field: 'nhom', message: 'Nhóm người nhận không hợp lệ (tat_ca | 30 | 90)' });
  }
  out.nhom = nhom;
  throwIfErrors(errors);
  return out;
}

function validateSanBroadcast(body = {}) {
  const { out, errors } = baseBroadcast(body);
  const doiTuong = String(body.doi_tuong || '').trim();
  if (!['kdl', 'kh'].includes(doiTuong)) {
    errors.push({ field: 'doi_tuong', message: 'Đối tượng nhận không hợp lệ (kdl | kh)' });
  }
  const phamVi = String(body.pham_vi || '').trim();
  if (!['mot', 'tat_ca'].includes(phamVi)) {
    errors.push({ field: 'pham_vi', message: 'Phạm vi gửi không hợp lệ (mot | tat_ca)' });
  }
  out.doi_tuong = doiTuong;
  out.pham_vi = phamVi;
  out.nguoi_nhan = phamVi === 'mot'
    ? reqStr(body.nguoi_nhan, 'nguoi_nhan', 'Người nhận', TOKEN_MAX, errors)
    : null;
  throwIfErrors(errors);
  return out;
}

module.exports = {
  validateKhReview,
  validateReviewReply,
  validateKdlBroadcast,
  validateSanBroadcast,
};
