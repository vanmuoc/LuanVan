const model = require('../../models/kdl/kdlTimeFeeModel');
const codeGenerator = require('../../shared/utils/codeGenerator');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const KHUNG_GIO_NOT_FOUND = 'Không tìm thấy khung giờ phục vụ';
const DA_PHAT_SINH_MSG =
  'Khung giờ đã phát sinh trong lịch trình nên được chuyển sang trạng thái Ngừng phục vụ';

async function listKhungGio(kdlMa) {
  return model.listKhungGio(kdlMa);
}

async function createKhungGio(kdlMa, payload) {
  const ma = await codeGenerator.nextCode('KGPV', 'khunggiophucvu', 'kgpvkdl_ma');
  return model.insertKhungGio(ma, kdlMa, payload);
}

async function updateKhungGio(kdlMa, kgMa, payload) {
  if (!(await model.findKhungGio(kgMa, kdlMa))) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, KHUNG_GIO_NOT_FOUND);
  }
  const updated = await model.updateKhungGio(kgMa, kdlMa, payload);
  if (!updated) throw new AppError(ERROR_CODES.NOT_FOUND, 404, KHUNG_GIO_NOT_FOUND);
  return updated;
}

async function deleteKhungGio(kdlMa, kgMa) {
  const shift = await model.findKhungGio(kgMa, kdlMa);
  if (!shift) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, KHUNG_GIO_NOT_FOUND);
  }
  const usage = await model.countKhungGioUsage(kgMa);
  if (usage.so_dv > 0 || usage.so_dtq > 0 || (usage.so_phat_sinh_khac || 0) > 0) {
    const blockers = shift.kgpvkdl_trangthai === true ? await model.findProductsLosingLastShift(kgMa) : [];
    if (blockers.length > 0) {
      const names = blockers.slice(0, 3).map((x) => x.ten).join(', ');
      const more = blockers.length > 3 ? ` và ${blockers.length - 3} sản phẩm khác` : '';
      throw new AppError(
        ERROR_CODES.CONFLICT,
        409,
        `Không thể ngừng phục vụ: ${names}${more} sẽ không còn khung giờ hoạt động. Hãy gán khung giờ khác trước.`
      );
    }
    await model.deactivateKhungGio(kgMa, kdlMa);
    return { deactivated: true, message: DA_PHAT_SINH_MSG };
  }
  const affected = await model.deleteKhungGio(kgMa, kdlMa);
  if (!affected) throw new AppError(ERROR_CODES.NOT_FOUND, 404, KHUNG_GIO_NOT_FOUND);
  return { deactivated: false, message: 'Đã xóa khung giờ phục vụ' };
}

async function listPhiHuy(kdlMa) {
  return model.listPhiHuy(kdlMa);
}

async function createPhiHuy(kdlMa, payload) {
  const ma = await codeGenerator.nextCode('PPHD', 'phuphihuydonkdl', 'pphd_kdl_ma');
  return model.insertPhiHuy(ma, kdlMa, payload);
}

module.exports = {
  listKhungGio,
  createKhungGio,
  updateKhungGio,
  deleteKhungGio,
  listPhiHuy,
  createPhiHuy,
};
