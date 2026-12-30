const model = require('../../models/kdl/dichVuKdlModel');
const priceStock = require('../../models/kdl/dichVuPriceStockModel');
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
const NOT_FOUND = 'Không tìm thấy dịch vụ';
const MAX_DAYS = 90;
const MEDIA = Object.freeze({
  anh: { list: 'listAnh', insert: 'insertAnh', remove: 'deleteAnh', prefix: 'HADV', table: 'hinhanhdvkdl', col: 'hadvkdl_ma', label: 'ảnh' },
  video: { list: 'listVideo', insert: 'insertVideo', remove: 'deleteVideo', prefix: 'VDV', table: 'videodvkdl', col: 'vdvkdl_ma', label: 'video' },
});
const enrich = (row) => (row ? { ...row, dvkdl_slug: encodeEntitySlug(row.dvkdl_ten, row.dvkdl_ma) } : null);
const requireFound = (row) => {
  if (!row) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND);
  return row;
};
async function assertRefs(kdlMa, payload) {
  await guard.assertDanhMucDvOwnedByKdl(payload.dmdvkdl_ma, kdlMa);
  await guard.assertLeafNganhDichVu(payload.ndv_ma);
  await guard.assertKdvListOwnedByKdl(payload.kdv_ma, kdlMa);
}
async function listDichVu(kdlMa, query = null) {
  if (!query || (!query.page && !query.pageSize)) return (await model.listDichVu(kdlMa)).map(enrich);
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const [rows, total] = await Promise.all([model.listDichVuPage(kdlMa, limit, offset), model.countDichVu(kdlMa)]);
  return { items: rows.map(enrich), meta: buildMeta(page, pageSize, total) };
}
async function getDichVu(kdlMa, ma) {
  const row = requireFound(await model.findDichVu(ma, kdlMa));
  const [kdv, khung_gio, hinh_anh, video, bang_gia] = await Promise.all([
    model.listKdvIds(ma),
    model.listKhungGio(ma),
    priceStock.listAnh(ma),
    priceStock.listVideo(ma),
    priceStock.listGiaMoiNhat(ma),
  ]);
  return enrich({
    ...row,
    kdv_ma: kdv.map((x) => x.kdv_ma),
    khung_gio,
    kgpvkdl_ma: khung_gio.filter((x) => x.kgpvkdl_trangthai !== false).map((x) => x.kgpvkdl_ma),
    hinh_anh, video, bang_gia,
  });
}
async function createDichVu(kdlMa, payload, files = null) {
  await assertRefs(kdlMa, payload);
  const uploaded = mediaHelper.normalizeUploadedFiles(files);
  const { ma, temp_id_map } = await withTransaction(async (client) => {
    const dma = await nextCode('DV', 'dichvu_kdl', 'dvkdl_ma', 6, client);
    await model.insertDichVu(dma, payload, client);
    await model.replaceKdv(dma, payload.kdv_ma, client);
    const synced = await shiftSaver.syncProductShifts('dv', kdlMa, dma, payload.khung_gio, client);
    await mediaHelper.appendProductMedia(priceStock, MEDIA, dma, uploaded, client);
    await model.insertStatus(dma, TT_CHUA_GUI, 'Tạo mới dịch vụ', client);
    return { ma: dma, temp_id_map: synced.temp_id_map };
  });
  return { ...(await getDichVu(kdlMa, ma)), temp_id_map };
}

async function updateDichVu(kdlMa, ma, payload, files = null) {
  const prev = requireFound(await model.findDichVu(ma, kdlMa));
  await assertRefs(kdlMa, payload);
  const uploaded = mediaHelper.normalizeUploadedFiles(files);
  const { temp_id_map } = await withTransaction(async (client) => {
    await model.updateDichVu(ma, payload, client);
    await model.replaceKdv(ma, payload.kdv_ma, client);
    const synced = await shiftSaver.syncProductShifts('dv', kdlMa, ma, payload.khung_gio, client);
    await autoStock.syncIfMaxChanged('dv', ma, prev.dvkdl_sovetoidatrongngay, payload.dvkdl_sovetoidatrongngay, client);
    await mediaHelper.appendProductMedia(priceStock, MEDIA, ma, uploaded, client);
    await model.insertStatus(ma, TT_CHUA_GUI, 'Cập nhật thông tin dịch vụ', client);
    return synced;
  });
  return { ...(await getDichVu(kdlMa, ma)), temp_id_map };
}
async function deleteDichVu(kdlMa, ma) {
  requireFound(await model.findDichVu(ma, kdlMa));
  const mediaUrls = await mediaHelper.listProductMediaUrls(priceStock, ma);
  try {
    const affected = await model.deleteDichVu(ma, kdlMa);
    if (!affected) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND);
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err && err.code === '23503') throw new AppError(ERROR_CODES.FK_CONSTRAINT, 409, 'Dịch vụ đã phát sinh trong lịch trình, không thể xóa');
    throw err;
  }
  mediaHelper.cleanupProductMediaUrls(mediaUrls);
  return { deleted: true, message: 'Đã xóa dịch vụ' };
}
async function addMedia(kdlMa, ma, body = {}, files = null) {
  requireFound(await model.findDichVu(ma, kdlMa));
  const merged = mediaHelper.mergeMediaInput(body, files);
  if (!merged.hinh_anh.length && !merged.video.length) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Vui lòng chọn ít nhất 1 ảnh hoặc video để tải lên');
  }
  await withTransaction(async (client) => {
    await mediaHelper.appendProductMedia(priceStock, MEDIA, ma, merged, client);
    await model.insertStatus(ma, TT_CHUA_GUI, 'Cập nhật ảnh/video dịch vụ', client);
  });
  return getDichVu(kdlMa, ma);
}

async function removeMedia(kdlMa, ma, kind, itemMa) {
  requireFound(await model.findDichVu(ma, kdlMa));
  const cfg = MEDIA[kind];
  let removed = null;
  await withTransaction(async (client) => {
    removed = await priceStock[cfg.remove](itemMa, ma, client);
    if (!removed) throw new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${cfg.label} cần xóa`);
    await model.insertStatus(ma, TT_CHUA_GUI, `Xóa ${cfg.label} dịch vụ`, client);
  });
  unlinkLocalUpload(Object.values(removed)[0]);
  return { deleted: true, message: `Đã xóa ${cfg.label} dịch vụ` };
}

const listGia = async (kdlMa, ma) => (requireFound(await model.findDichVu(ma, kdlMa)), priceStock.listGiaMoiNhat(ma));

async function addGia(kdlMa, ma, payload) {
  requireFound(await model.findDichVu(ma, kdlMa));
  if (!(await priceStock.existsKhungGioOfProduct(ma, payload.kgpvkdl_ma))) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Khung giờ đã chọn không thuộc dịch vụ này');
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
  requireFound(await model.findDichVu(ma, kdlMa));
  const tu = query.tu_ngay || todayVn();
  const den = query.den_ngay || shiftDate(tu, 30);
  const dates = buildDateRange(tu, den, MAX_DAYS);
  return priceStock.listTon(ma, dates[0], dates[dates.length - 1]);
}

async function addTon(kdlMa, ma, payload) {
  const product = requireFound(await model.findDichVu(ma, kdlMa));
  if (!(await priceStock.existsKhungGioOfProduct(ma, payload.kgpvkdl_ma))) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Khung giờ đã chọn không thuộc dịch vụ này');
  }
  const max = product.dvkdl_sovetoidatrongngay;
  const sovetoida = payload.sovetoida === null || payload.sovetoida === undefined ? max : payload.sovetoida;
  if (sovetoida > max || payload.soluongton > sovetoida) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Số lượng tồn phải nằm trong khoảng 0 đến số vé tối đa mỗi ngày của dịch vụ');
  }
  const dates = buildDateRange(payload.tu_ngay, payload.den_ngay, MAX_DAYS);
  const inserted = await priceStock.upsertTonRange(ma, payload.dtv_ma, payload.kgpvkdl_ma, dates, payload.soluongton, sovetoida);
  if (inserted && !Array.isArray(inserted) && inserted.exceededSnapshotMax !== undefined) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, `Có ngày đã khởi tạo với giới hạn ${inserted.exceededSnapshotMax} vé/ngày (nhỏ hơn tồn ${payload.soluongton})`);
  }
  return { so_ngay: inserted.length, message: `Đã mở bán tồn vé cho ${inserted.length} ngày` };
}
const updateKhungGio = async (kdlMa, ma, shifts) => {
  const { temp_id_map } = await shiftSaver.saveShifts('dv', kdlMa, ma, shifts, model);
  return { ...(await getDichVu(kdlMa, ma)), temp_id_map };
};
const updateSoVeToiDa = (kdlMa, ma, sovetoida) => autoStock.updateMaxStock('dv', kdlMa, ma, sovetoida, model);
const submitForReview = async (kdlMa, ma) => reviewSubmit.submit('dv', kdlMa, requireFound(await model.findDichVu(ma, kdlMa)));

module.exports = {
  listDichVu, getDichVu, createDichVu, updateDichVu, deleteDichVu,
  addMedia, removeMedia, listGia, addGia, listTon, addTon, submitForReview, updateKhungGio, updateSoVeToiDa,
};
