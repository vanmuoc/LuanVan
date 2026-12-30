const model = require('../../models/kdl/kdlTimeFeeModel');
const guard = require('../../shared/services/ownershipGuard');
const codeGenerator = require('../../shared/utils/codeGenerator');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const KHUNG_GIO_NOT_FOUND = 'Không tìm thấy khung giờ phục vụ';
const DA_PHAT_SINH_MSG =
  'Khung giờ đã phát sinh trong lịch trình nên được chuyển sang trạng thái Ngừng phục vụ';

const fmtTime8 = (val) => {
  const s = String(val ?? '').trim();
  return s.length === 5 ? `${s}:00` : s.slice(0, 8);
};

function enrichKhungGio(row) {
  if (!row) return null;
  const isDv = Boolean(row.dvkdl_ma);
  const ten = isDv ? row.dvkdl_ten : row.dtq_ten;
  const ma = isDv ? row.dvkdl_ma : row.dtq_ma;
  return {
    ...row,
    loai: isDv ? 'dich-vu' : 'diem-tham-quan',
    loai_ten: isDv ? 'Dịch vụ' : 'Điểm tham quan',
    san_pham_ten: ten || null,
    san_pham_slug: ten && ma ? encodeEntitySlug(ten, ma) : null,
    da_phat_sinh_lich_trinh: Boolean(row.da_phat_sinh_lich_trinh),
  };
}

async function listKhungGio(kdlMa) {
  const list = await model.listKhungGio(kdlMa);
  return list.map(enrichKhungGio);
}

async function createKhungGio(kdlMa, payload) {
  const dvkdlMa = payload.dvkdl_ma || null;
  const dtqMa = payload.dtq_ma || null;
  if ((dvkdlMa && dtqMa) || (!dvkdlMa && !dtqMa)) {
    throw new AppError(
      ERROR_CODES.VALIDATION_ERROR,
      422,
      'Vui lòng chọn đúng 1 dịch vụ hoặc 1 điểm tham quan áp dụng khung giờ'
    );
  }
  if (dvkdlMa) await guard.assertDichVuOwnedByKdl(dvkdlMa, kdlMa);
  if (dtqMa) await guard.assertDtqOwnedByKdl(dtqMa, kdlMa);

  const ma = await codeGenerator.nextCode('KGPV', 'khunggiophucvu', 'kgpvkdl_ma');
  await model.insertKhungGio(ma, kdlMa, { ...payload, dvkdl_ma: dvkdlMa, dtq_ma: dtqMa });
  if (payload.kgpvkdl_trangthai !== false) {
    await model.seedOwnerStock(dvkdlMa, dtqMa);
  }
  return enrichKhungGio(await model.findKhungGio(ma, kdlMa));
}

async function updateKhungGio(kdlMa, kgMa, payload) {
  const shift = await model.findKhungGio(kgMa, kdlMa);
  if (!shift) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, KHUNG_GIO_NOT_FOUND);
  }
  const usage = await model.countItineraryUsage(kgMa);
  const hasItinerary = Number(usage?.so_dv || 0) + Number(usage?.so_dtq || 0) > 0;
  const timeChanged =
    fmtTime8(shift.kgpvkdl_batdau) !== fmtTime8(payload.kgpvkdl_batdau) ||
    fmtTime8(shift.kgpvkdl_ketthuc) !== fmtTime8(payload.kgpvkdl_ketthuc);
  if (hasItinerary && timeChanged) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      409,
      'Khung giờ đã phát sinh trong lịch trình nên không được thay đổi giờ bắt đầu hoặc giờ kết thúc'
    );
  }
  if (shift.kgpvkdl_trangthai === true && payload.kgpvkdl_trangthai === false) {
    const others = await model.countOtherActiveShifts(kgMa, shift.dvkdl_ma, shift.dtq_ma);
    if (others === 0) {
      const ownerName = shift.dvkdl_ten || shift.dtq_ten || 'sản phẩm này';
      throw new AppError(
        ERROR_CODES.CONFLICT,
        409,
        `Không thể ngừng phục vụ khung giờ hoạt động duy nhất của "${ownerName}". Hãy thêm hoặc bật khung giờ khác trước.`
      );
    }
  }
  const updated = await model.updateKhungGio(kgMa, kdlMa, payload);
  if (!updated) throw new AppError(ERROR_CODES.NOT_FOUND, 404, KHUNG_GIO_NOT_FOUND);
  if (payload.kgpvkdl_trangthai !== false) {
    await model.seedOwnerStock(shift.dvkdl_ma, shift.dtq_ma);
  }
  return enrichKhungGio(await model.findKhungGio(kgMa, kdlMa));
}

async function deleteKhungGio(kdlMa, kgMa) {
  const shift = await model.findKhungGio(kgMa, kdlMa);
  if (!shift) {
    throw new AppError(ERROR_CODES.NOT_FOUND, 404, KHUNG_GIO_NOT_FOUND);
  }
  if (shift.kgpvkdl_trangthai === true) {
    const others = await model.countOtherActiveShifts(kgMa, shift.dvkdl_ma, shift.dtq_ma);
    if (others === 0) {
      const ownerName = shift.dvkdl_ten || shift.dtq_ten || 'sản phẩm này';
      throw new AppError(
        ERROR_CODES.CONFLICT,
        409,
        `Không thể xóa hoặc ngừng khung giờ hoạt động duy nhất của "${ownerName}". Hãy thêm khung giờ khác trước.`
      );
    }
  }
  const usage = await model.countItineraryUsage(kgMa);
  if (Number(usage?.so_dv || 0) + Number(usage?.so_dtq || 0) > 0) {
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
