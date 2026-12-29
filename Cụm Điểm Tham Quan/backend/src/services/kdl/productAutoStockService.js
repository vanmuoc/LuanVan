const dvAuto = require('../../models/common/dvAutoStockModel');
const dtqAuto = require('../../models/common/dtqAutoStockModel');
const { withTransaction } = require('../../shared/utils/tx');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const DEFAULT_WINDOW_DAYS = 90;

const KINDS = Object.freeze({
  dv: {
    auto: dvAuto,
    find: 'findDichVu',
    maxCol: 'dvkdl_sovetoidatrongngay',
    label: 'dịch vụ',
  },
  dtq: {
    auto: dtqAuto,
    find: 'findDiemThamQuan',
    maxCol: 'dtq_sovetoidatrongngay',
    label: 'điểm tham quan',
  },
});

function cfgOf(kind) {
  const cfg = KINDS[kind];
  if (!cfg) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Loại sản phẩm không hợp lệ');
  return cfg;
}

/**
 * Đồng bộ tồn khi cột số lượng tối đa thay đổi trên form cập nhật sản phẩm:
 * từ thời điểm hiện tại về sau đặt lại tồn = tối đa mới, tồn cũ giữ nguyên.
 */
async function syncIfMaxChanged(kind, ma, prevMax, nextMax, client) {
  const { auto } = cfgOf(kind);
  if (Number(prevMax) !== Number(nextMax)) {
    await auto.resetFutureStockToMax(ma, Number(nextMax), client);
    await auto.seedShiftsWindow(ma, DEFAULT_WINDOW_DAYS, client);
  }
}

/**
 * Lưu riêng Số vé tối đa (thao tác vận hành — KHÔNG ghi lại trạng thái duyệt CHUA_GUI_DUYET).
 * Nếu giá trị mới khác giá trị cũ, cập nhật lại toàn bộ tồn từ thời điểm sửa về sau bằng số mới.
 */
function updateMaxStock(kind, kdlMa, ma, sovetoida, productModel) {
  const cfg = cfgOf(kind);
  const nextMax = Number(sovetoida);
  return withTransaction(async (tx) => {
    const product = await productModel[cfg.find](ma, kdlMa, tx);
    if (!product) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${cfg.label}`);
    }
    const prevMax = Number(product[cfg.maxCol]);
    await cfg.auto.updateMaxColumn(ma, nextMax, tx);
    if (prevMax !== nextMax) {
      await cfg.auto.resetFutureStockToMax(ma, nextMax, tx);
    }
    await cfg.auto.seedShiftsWindow(ma, DEFAULT_WINDOW_DAYS, tx);
    return { ...product, [cfg.maxCol]: nextMax };
  });
}

module.exports = {
  DEFAULT_WINDOW_DAYS,
  syncIfMaxChanged,
  updateMaxStock,
};
