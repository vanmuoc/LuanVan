const reviewModel = require('../../models/kdl/productReviewModel');
const readinessModel = require('../../models/kdl/kdlReadinessModel');
const dvModel = require('../../models/kdl/dichVuKdlModel');
const dtqModel = require('../../models/kdl/diemThamQuanModel');
const conditions = require('./kdlReadinessConditions');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const { KIND, item, sepayCondition, cancelPolicyCondition, nganhFeeCondition, productConditions } = conditions;

function kindConfig(loai) {
  const cfg = KIND[loai];
  if (!cfg) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Loại sản phẩm không hợp lệ (chỉ nhận dv hoặc dtq)');
  return cfg;
}

async function findOwnedProduct(loai, kdlMa, ma) {
  const cfg = kindConfig(loai);
  const row = loai === 'dtq'
    ? await dtqModel.findDiemThamQuan(ma, kdlMa)
    : await dvModel.findDichVu(ma, kdlMa);
  if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${cfg.label}`);
  return row;
}

async function kdlSetupConditions(kdlMa, loai) {
  const cfg = kindConfig(loai);
  const [soKdv, soDanhMuc, soNganhLa, sepay, policy] = await Promise.all([
    readinessModel.countKdv(kdlMa),
    loai === 'dtq' ? readinessModel.countDanhMucDtq(kdlMa) : readinessModel.countDanhMucDv(kdlMa),
    readinessModel.countLeafNganh(),
    sepayCondition(kdlMa, true),
    cancelPolicyCondition(kdlMa),
  ]);
  return [
    item(
      'khu_dich_vu', 'chan_tao', soKdv > 0,
      'Khu dịch vụ',
      'Cần ít nhất 1 khu dịch vụ nội bộ để gắn sản phẩm.',
      'cau_hinh_khu_dich_vu'
    ),
    item(
      'danh_muc', 'chan_tao', soDanhMuc > 0,
      `Danh mục ${cfg.label}`,
      `Cần ít nhất 1 ${cfg.danh_muc_label} do bạn tạo để phân loại sản phẩm.`,
      'cau_hinh_danh_muc'
    ),
    item(
      'nganh_la', 'chan_tao', soNganhLa > 0,
      'Ngành dịch vụ lá',
      'Sàn chưa mở ngành dịch vụ lá nào để chọn cho sản phẩm.',
      'de_xuat_danh_muc'
    ),
    sepay,
    policy,
  ];
}

function summarize(loai, list) {
  const chanTaoOk = list.filter((x) => x.muc_do === 'chan_tao').every((x) => x.dat);
  const guiDuyetOk = list.filter((x) => x.muc_do === 'chan_gui_duyet').every((x) => x.dat);
  return {
    loai,
    co_the_tao_nhap: chanTaoOk,
    co_the_gui_duyet: chanTaoOk && guiDuyetOk,
    so_dieu_kien: list.length,
    so_dat: list.filter((x) => x.dat).length,
    danh_sach: list,
  };
}

/**
 * Preflight: trả toàn bộ điều kiện (đã đạt/chưa đạt) để FE cảnh báo ngay khi mở form.
 * Truyền `ma` để kèm điều kiện cấp sản phẩm (ảnh, khung giờ, giá, phí ngành) của sản phẩm đã lưu.
 */
async function getReadiness(kdlMa, { loai = 'dv', ma = null } = {}) {
  kindConfig(loai);
  const list = await kdlSetupConditions(kdlMa, loai);
  if (ma) {
    const product = await findOwnedProduct(loai, kdlMa, ma);
    const ready = await reviewModel[loai === 'dtq' ? 'readyDtq' : 'readyDv'](ma);
    list.push(...productConditions(loai, ready));
    if (product.ndv_ma) list.push(await nganhFeeCondition(product.ndv_ma));
  }
  return summarize(loai, list);
}

module.exports = { getReadiness, kdlSetupConditions, summarize };
