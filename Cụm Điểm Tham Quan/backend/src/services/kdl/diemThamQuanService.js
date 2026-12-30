const model = require('../../models/kdl/diemThamQuanModel');
const priceStock = require('../../models/kdl/dtqPriceStockModel');
const guard = require('../../shared/services/ownershipGuard');
const reviewSubmit = require('../../shared/services/reviewSubmitService');
const shiftSaver = require('../../shared/services/productShiftService');
const autoStock = require('./productAutoStockService');
const { unlinkLocalUpload } = require('../../shared/utils/uploadFiles');
const mediaHelper = require('./kdlProductMediaHelper');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { buildDateRange, todayVn, shiftDate } = require('../../shared/utils/dateRange');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { withTransaction } = require('../../shared/utils/tx');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const TT_CHUA_GUI = 'CHUA_GUI_DUYET';
const NOT_FOUND = 'Không tìm thấy điểm tham quan';
const MAX_DAYS = 90;
const MEDIA = Object.freeze({
  anh: { list: 'listAnh', insert: 'insertAnh', remove: 'deleteAnh', prefix: 'HADTQ', table: 'hinhanhdtq', col: 'hadtq_ma', label: 'ảnh' },
  video: { list: 'listVideo', insert: 'insertVideo', remove: 'deleteVideo', prefix: 'VDTQ', table: 'videodtq', col: 'vdtq_ma', label: 'video' },
});

function enrich(row) {
  return row ? { ...row, dtq_slug: encodeEntitySlug(row.dtq_ten, row.dtq_ma) } : null;
}
function requireFound(row) {
  if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND);
  return row;
}
async function assertRefs(kdlMa, payload) {
  await guard.assertDanhMucDtqOwnedByKdl(payload.dmdtq_ma, kdlMa);
  await guard.assertLeafNganhDichVu(payload.ndv_ma);
  await guard.assertKdvListOwnedByKdl([payload.kdv_ma], kdlMa);
}
async function listDiemThamQuan(kdlMa, query = null) {
  if (!query || (!query.page && !query.pageSize)) return (await model.listDiemThamQuan(kdlMa)).map(enrich);
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const [rows, total] = await Promise.all([model.listDiemThamQuanPage(kdlMa, limit, offset), model.countDiemThamQuan(kdlMa)]);
  return { items: rows.map(enrich), meta: buildMeta(page, pageSize, total) };
}
async function getDiemThamQuan(kdlMa, ma) {
  const row = requireFound(await model.findDiemThamQuan(ma, kdlMa));
  const [khung_gio, hinh_anh, video, bang_gia] = await Promise.all([
    model.listKhungGio(ma),
    priceStock.listAnh(ma),
    priceStock.listVideo(ma),
    priceStock.listGiaMoiNhat(ma),
  ]);
  return enrich({
    ...row,
    khung_gio,
    kgpvkdl_ma: khung_gio.filter((x) => x.kgpvkdl_trangthai !== false).map((x) => x.kgpvkdl_ma),
    hinh_anh, video, bang_gia,
  });
}
async function createDiemThamQuan(kdlMa, payload, files = null) {
  await assertRefs(kdlMa, payload);
  const uploaded = mediaHelper.normalizeUploadedFiles(files);
  const { ma, temp_id_map } = await withTransaction(async (client) => {
    const dma = await nextCode('DTQ', 'diem_tham_quan', 'dtq_ma', 6, client);
    await model.insertDiemThamQuan(dma, payload, client);
    const synced = await shiftSaver.syncProductShifts('dtq', kdlMa, dma, payload.khung_gio, client);
    await mediaHelper.appendProductMedia(priceStock, MEDIA, dma, uploaded, client);
    await model.insertStatus(dma, TT_CHUA_GUI, 'Tạo mới điểm tham quan', client);
    return { ma: dma, temp_id_map: synced.temp_id_map };
  });
  return { ...(await getDiemThamQuan(kdlMa, ma)), temp_id_map };
}
async function updateDiemThamQuan(kdlMa, ma, payload, files = null) {
  const prev = requireFound(await model.findDiemThamQuan(ma, kdlMa));
  await assertRefs(kdlMa, payload);
  const uploaded = mediaHelper.normalizeUploadedFiles(files);
  const { temp_id_map } = await withTransaction(async (client) => {
    await model.updateDiemThamQuan(ma, payload, client);
    const synced = await shiftSaver.syncProductShifts('dtq', kdlMa, ma, payload.khung_gio, client);
    await autoStock.syncIfMaxChanged('dtq', ma, prev.dtq_sovetoidatrongngay, payload.dtq_sovetoidatrongngay, client);
    await mediaHelper.appendProductMedia(priceStock, MEDIA, ma, uploaded, client);
    await model.insertStatus(ma, TT_CHUA_GUI, 'Cập nhật thông tin điểm tham quan', client);
    return synced;
  });
  return { ...(await getDiemThamQuan(kdlMa, ma)), temp_id_map };
}
async function deleteDiemThamQuan(kdlMa, ma) {
  requireFound(await model.findDiemThamQuan(ma, kdlMa));
  const mediaUrls = await mediaHelper.listProductMediaUrls(priceStock, ma);
  try {
    const affected = await model.deleteDiemThamQuan(ma, kdlMa);
    if (!affected) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND);
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err && err.code === '23503') {
      throw new AppError(ERROR_CODES.FK_CONSTRAINT, 409, 'Điểm tham quan đã phát sinh trong lịch trình, không thể xóa');
    }
    throw err;
  }
  mediaHelper.cleanupProductMediaUrls(mediaUrls);
  return { deleted: true, message: 'Đã xóa điểm tham quan' };
}
async function addMedia(kdlMa, ma, body = {}, files = null) {
  requireFound(await model.findDiemThamQuan(ma, kdlMa));
  const merged = mediaHelper.mergeMediaInput(body, files);
  if (!merged.hinh_anh.length && !merged.video.length) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Vui lòng chọn ít nhất 1 ảnh hoặc video để tải lên');
  }
  await withTransaction(async (client) => {
    await mediaHelper.appendProductMedia(priceStock, MEDIA, ma, merged, client);
    await model.insertStatus(ma, TT_CHUA_GUI, 'Cập nhật ảnh/video điểm tham quan', client);
  });
  return getDiemThamQuan(kdlMa, ma);
}
async function removeMedia(kdlMa, ma, kind, itemMa) {
  requireFound(await model.findDiemThamQuan(ma, kdlMa));
  const cfg = MEDIA[kind];
  let removed = null;
  await withTransaction(async (client) => {
    removed = await priceStock[cfg.remove](itemMa, ma, client);
    if (!removed) throw new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${cfg.label} cần xóa`);
    await model.insertStatus(ma, TT_CHUA_GUI, `Xóa ${cfg.label} điểm tham quan`, client);
  });
  unlinkLocalUpload(Object.values(removed)[0]);
  return { deleted: true, message: `Đã xóa ${cfg.label} điểm tham quan` };
}
const listGia = async (kdlMa, ma) => (requireFound(await model.findDiemThamQuan(ma, kdlMa)), priceStock.listGiaMoiNhat(ma));
async function addGia(kdlMa, ma, payload) {
  requireFound(await model.findDiemThamQuan(ma, kdlMa));
  if (!(await priceStock.existsKhungGioOfProduct(ma, payload.kgpvkdl_ma))) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Khung giờ đã chọn không thuộc điểm tham quan này');
  }
  try {
    const row = await priceStock.insertGia(ma, payload.dtv_ma, payload.kgpvkdl_ma, payload.gia);
    return { ...row, message: 'Đã thêm mức giá mới' };
  } catch (err) {
    if (err && err.code === '23503') throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Đối tượng vé đã chọn không tồn tại');
    throw err;
  }
}
async function listTon(kdlMa, ma, query = {}) {
  requireFound(await model.findDiemThamQuan(ma, kdlMa));
  const tu = query.tu_ngay || todayVn();
  const den = query.den_ngay || shiftDate(tu, 30);
  const dates = buildDateRange(tu, den, MAX_DAYS);
  return priceStock.listTon(ma, dates[0], dates[dates.length - 1]);
}
async function addTon(kdlMa, ma, payload) {
  const product = requireFound(await model.findDiemThamQuan(ma, kdlMa));
  if (!(await priceStock.existsKhungGioOfProduct(ma, payload.kgpvkdl_ma))) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Khung giờ đã chọn không thuộc điểm tham quan này');
  }
  const max = product.dtq_sovetoidatrongngay;
  const sovetoida = payload.sovetoida === null || payload.sovetoida === undefined ? max : payload.sovetoida;
  if (sovetoida > max || payload.soluongton > sovetoida) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Số lượng tồn phải nằm trong khoảng 0 đến số vé tối đa mỗi ngày của điểm tham quan');
  }
  const dates = buildDateRange(payload.tu_ngay, payload.den_ngay, MAX_DAYS);
  const inserted = await priceStock.upsertTonRange(ma, payload.dtv_ma, payload.kgpvkdl_ma, dates, payload.soluongton, sovetoida);
  if (inserted && !Array.isArray(inserted) && inserted.exceededSnapshotMax !== undefined) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, `Có ngày đã khởi tạo với giới hạn ${inserted.exceededSnapshotMax} vé/ngày (nhỏ hơn tồn ${payload.soluongton})`);
  }
  return { so_ngay: inserted.length, message: `Đã mở bán tồn vé cho ${inserted.length} ngày` };
}
const updateKhungGio = async (kdlMa, ma, shifts) => {
  const { temp_id_map } = await shiftSaver.saveShifts('dtq', kdlMa, ma, shifts, model);
  return { ...(await getDiemThamQuan(kdlMa, ma)), temp_id_map };
};
const updateSoVeToiDa = (kdlMa, ma, sovetoida) => autoStock.updateMaxStock('dtq', kdlMa, ma, sovetoida, model);
const submitForReview = async (kdlMa, ma) => reviewSubmit.submit('dtq', kdlMa, requireFound(await model.findDiemThamQuan(ma, kdlMa)));

module.exports = {
  listDiemThamQuan, getDiemThamQuan, createDiemThamQuan, updateDiemThamQuan, deleteDiemThamQuan,
  addMedia, removeMedia, listGia, addGia, listTon, addTon, submitForReview, updateKhungGio, updateSoVeToiDa,
};
