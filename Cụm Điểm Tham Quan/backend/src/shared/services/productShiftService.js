const shiftModel = require('../../models/kdl/kdlProductShiftModel');
const codeGenerator = require('../utils/codeGenerator');
const { withTransaction } = require('../utils/tx');
const { AppError } = require('../errors/AppError');
const { ERROR_CODES } = require('../errors/codes');

const KINDS = Object.freeze({
  dv: { find: 'findDichVu', label: 'dịch vụ' },
  dtq: { find: 'findDiemThamQuan', label: 'điểm tham quan' },
});

const fmtTime8 = (val) => {
  const s = String(val ?? '').trim();
  return s.length === 5 ? `${s}:00` : s.slice(0, 8);
};

async function syncProductShifts(kind, kdlMa, productMa, incomingShifts, client) {
  if (!KINDS[kind]) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Loại sản phẩm không hợp lệ');
  }
  const items = Array.isArray(incomingShifts) ? incomingShifts : [];
  if (!items.length || !items.some((s) => s.kgpvkdl_trangthai !== false)) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      409,
      'Sản phẩm phải có ít nhất 1 khung giờ đang hoạt động'
    );
  }

  const existing = await shiftModel.listOwnerShifts(kind, productMa, client);
  const existingMap = new Map(existing.map((r) => [r.kgpvkdl_ma, r]));
  const incomingIds = new Set();

  for (const item of items) {
    if (item.kgpvkdl_ma) {
      if (!existingMap.has(item.kgpvkdl_ma)) {
        throw new AppError(ERROR_CODES.FORBIDDEN, 403, 'Khung giờ không thuộc sản phẩm này');
      }
      incomingIds.add(item.kgpvkdl_ma);
    }
  }

  for (const old of existing) {
    if (!incomingIds.has(old.kgpvkdl_ma)) {
      if (old.da_phat_sinh_lich_trinh) {
        await shiftModel.deactivateByMa(old.kgpvkdl_ma, kdlMa, client);
      } else {
        await shiftModel.deleteByMa(old.kgpvkdl_ma, kdlMa, client);
      }
    }
  }

  const temp_id_map = {};
  for (const item of items) {
    if (item.kgpvkdl_ma) {
      const old = existingMap.get(item.kgpvkdl_ma);
      const timeChanged =
        fmtTime8(old.kgpvkdl_batdau) !== fmtTime8(item.kgpvkdl_batdau) ||
        fmtTime8(old.kgpvkdl_ketthuc) !== fmtTime8(item.kgpvkdl_ketthuc);
      if (old.da_phat_sinh_lich_trinh && timeChanged) {
        throw new AppError(
          ERROR_CODES.CONFLICT,
          409,
          `Khung giờ "${old.kgpvkdl_ten}" đã phát sinh trong lịch trình nên không được thay đổi giờ bắt đầu/kết thúc`
        );
      }
      await shiftModel.updateByMa(item.kgpvkdl_ma, kdlMa, item, client);
    } else {
      const newMa = await codeGenerator.nextCode('KGPV', 'khunggiophucvu', 'kgpvkdl_ma', 6, client);
      await shiftModel.insertForOwner(kind, newMa, kdlMa, productMa, item, client);
      if (item.temp_id) temp_id_map[item.temp_id] = newMa;
    }
  }

  await shiftModel.seedOwnerStock(kind, productMa, 90, client);
  return { temp_id_map };
}

/**
 * Lưu riêng danh sách khung giờ của DV/ĐTQ — không ghi thêm trạng thái duyệt.
 * Chỉ áp dụng cho cấu hình vận hành; nội dung sản phẩm vẫn đi luồng cập nhật/duyệt riêng.
 */
function saveShifts(kind, kdlMa, ma, incomingShifts, productModel) {
  const cfg = KINDS[kind];
  if (!cfg) throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Loại sản phẩm không hợp lệ');
  return withTransaction(async (tx) => {
    const product = await productModel[cfg.find](ma, kdlMa, tx);
    if (!product) {
      throw new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${cfg.label}`);
    }
    const { temp_id_map } = await syncProductShifts(kind, kdlMa, ma, incomingShifts, tx);
    return { product, temp_id_map };
  });
}

module.exports = { syncProductShifts, saveShifts };
