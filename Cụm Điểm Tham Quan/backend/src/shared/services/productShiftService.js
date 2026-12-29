const guard = require('./ownershipGuard');
const { withTransaction } = require('../utils/tx');
const { AppError } = require('../errors/AppError');
const { ERROR_CODES } = require('../errors/codes');

const KINDS = Object.freeze({
  dv: { find: 'findDichVu', label: 'dịch vụ' },
  dtq: { find: 'findDiemThamQuan', label: 'điểm tham quan' },
});

/**
 * Lưu riêng danh sách khung giờ của DV/ĐTQ — không ghi thêm trạng thái duyệt.
 * Chỉ áp dụng cho cấu hình vận hành; nội dung sản phẩm vẫn đi luồng cập nhật/duyệt riêng.
 */
function saveShifts(kind, kdlMa, ma, kgIds, model) {
  const cfg = KINDS[kind];
  if (!cfg) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Loại sản phẩm không hợp lệ');
  return withTransaction(async (tx) => {
    const product = await model[cfg.find](ma, kdlMa, tx);
    if (!product) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${cfg.label}`);
    }
    await guard.assertKhungGioListOwnedByKdl(kgIds, kdlMa, tx);
    await model.replaceKhungGio(ma, kgIds, tx);
    return product;
  });
}

module.exports = { saveShifts };
