const model = require('../../models/san/sanNganhChietKhauModel');
const feeModel = require('../../models/san/sanNganhChietKhauFeeModel');
const notify = require('./sanChietKhauNotifyService');
const tx = require('../../shared/utils/tx');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const NOT_FOUND_MSG = 'Không tìm thấy ngành dịch vụ';
const LEAF_MSG = 'Chỉ ngành lá (không có ngành con) mới được cấu hình % chiết khấu sàn';
const MIN_LEAD_MS = 24 * 60 * 60 * 1000;

function conflict(message) {
  return new AppError(ERROR_CODES.CONFLICT, 409, message);
}

function validation(message) {
  return new AppError(ERROR_CODES.VALIDATION_ERROR, 422, message);
}

async function findNganhOrFail(ndvMa) {
  const current = await model.findNganh(ndvMa);
  if (!current) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND_MSG);
  return current;
}

function normalizeThoidiem(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const ms = Date.parse(String(value));
  if (!Number.isFinite(ms)) throw validation('Thời điểm áp dụng không đúng định dạng');
  return new Date(ms).toISOString();
}

function assertLeadTime(thoidiem) {
  if (thoidiem && Date.parse(thoidiem) - Date.now() < MIN_LEAD_MS) {
    throw validation('Mốc hẹn phải cách hiện tại ít nhất 24 giờ; chọn "Áp dụng ngay" nếu muốn áp dụng luôn');
  }
}

function withStatus(list, asOfMs = null) {
  const mocMs = asOfMs ?? Date.now();
  let currentSeen = false;
  let mocSeen = false;
  return list.map((row) => {
    let trang_thai = 'SAP_AP_DUNG';
    if (row.da_ap_dung) {
      trang_thai = currentSeen ? 'DA_AP_DUNG' : 'DANG_AP_DUNG';
      currentSeen = true;
    }
    // Cờ phụ chỉ để tô sáng "mốc đang hiệu lực tại thời điểm xem"; không thay đổi quyền sửa.
    let hieu_luc_tai_moc = false;
    if (!mocSeen && Date.parse(row.pcks_thoidiem) <= mocMs) {
      hieu_luc_tai_moc = true;
      mocSeen = true;
    }
    return { ...row, trang_thai, hieu_luc_tai_moc };
  });
}

function shape(record, extra = {}) {
  return {
    pcks_thoidiem: record.pcks_thoidiem,
    pcks_phantram: record.pcks_phantram,
    ...extra,
  };
}

async function listChietKhau(ndvMa, asOf = null) {
  await findNganhOrFail(ndvMa);
  const rows = await feeModel.listChietKhau(ndvMa);
  return withStatus(rows, asOf ? Date.parse(asOf) : null);
}

async function previewTacDong(ndvMa) {
  const nganh = await findNganhOrFail(ndvMa);
  const [impact, muc] = await Promise.all([
    notify.previewAudience(ndvMa),
    feeModel.findCurrent(ndvMa),
  ]);
  return { ndv_ten: nganh.ndv_ten, muc_hien_hanh: muc ? muc.pcks_phantram : null, ...impact };
}

async function addChietKhau(ndvMa, pcks_phantram, stmdtdlMa, pcks_thoidiem) {
  const nganh = await findNganhOrFail(ndvMa);
  if ((await model.countChildren(ndvMa)) > 0) throw validation(LEAF_MSG);
  const thoidiem = normalizeThoidiem(pcks_thoidiem);
  assertLeadTime(thoidiem);
  if (thoidiem && (await feeModel.findMilestone(ndvMa, stmdtdlMa, thoidiem))) {
    throw conflict('Đã có mốc phí trùng thời điểm áp dụng');
  }
  const truoc = await feeModel.findCurrent(ndvMa);
  return tx.withTransaction(async (client) => {
    const record = await model.insertChietKhau(ndvMa, stmdtdlMa, pcks_phantram, thoidiem, client);
    const impact = await notify.notifyAudience(ndvMa, {
      ndv_ten: nganh.ndv_ten,
      muc_cu: truoc ? truoc.pcks_phantram : null,
      muc_moi: record.pcks_phantram,
      thoidiem: record.pcks_thoidiem,
      hanh_dong: 'THEM',
    }, client);
    return shape(record, {
      la_tuong_lai: Boolean(thoidiem),
      muc_truoc: truoc ? truoc.pcks_phantram : null,
      ...impact,
    });
  });
}

async function updateChietKhau(ndvMa, thoidiemCu, payload, stmdtdlMa) {
  const nganh = await findNganhOrFail(ndvMa);
  const cu = normalizeThoidiem(thoidiemCu);
  if (!cu) throw validation('Thiếu mốc phí cần sửa');
  const milestone = await feeModel.findMilestone(ndvMa, stmdtdlMa, cu);
  if (!milestone) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy mốc phí cần sửa');
  if (!milestone.chua_hieu_luc) throw validation('Mốc phí đã áp dụng nên không thể sửa');
  const moi = normalizeThoidiem(payload.pcks_thoidiem);
  assertLeadTime(moi);
  if (moi && moi !== cu && (await feeModel.findMilestone(ndvMa, stmdtdlMa, moi))) {
    throw conflict('Đã có mốc phí trùng thời điểm áp dụng');
  }
  const truoc = await feeModel.findCurrent(ndvMa);
  return tx.withTransaction(async (client) => {
    const record = await feeModel.updateChietKhau(ndvMa, stmdtdlMa, cu, moi, payload.pcks_phantram, client);
    if (!record) throw validation('Mốc phí đã áp dụng nên không thể sửa');
    const impact = await notify.notifyAudience(ndvMa, {
      ndv_ten: nganh.ndv_ten,
      muc_cu: truoc ? truoc.pcks_phantram : null,
      muc_moi: record.pcks_phantram,
      thoidiem: record.pcks_thoidiem,
      hanh_dong: 'SUA',
    }, client);
    return shape(record, {
      la_tuong_lai: true,
      muc_truoc: truoc ? truoc.pcks_phantram : null,
      ...impact,
    });
  });
}

async function removeChietKhau(ndvMa, thoidiem, stmdtdlMa) {
  const nganh = await findNganhOrFail(ndvMa);
  const cu = normalizeThoidiem(thoidiem);
  if (!cu) throw validation('Thiếu mốc phí cần hủy');
  const milestone = await feeModel.findMilestone(ndvMa, stmdtdlMa, cu);
  if (!milestone) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy mốc phí cần hủy');
  if (!milestone.chua_hieu_luc) throw validation('Mốc phí đã áp dụng nên không thể hủy');
  const truoc = await feeModel.findCurrent(ndvMa);
  return tx.withTransaction(async (client) => {
    const removed = await feeModel.deleteChietKhau(ndvMa, stmdtdlMa, cu, client);
    if (!removed) throw validation('Mốc phí đã áp dụng nên không thể hủy');
    const impact = await notify.notifyAudience(ndvMa, {
      ndv_ten: nganh.ndv_ten,
      muc_cu: truoc ? truoc.pcks_phantram : null,
      muc_moi: null,
      thoidiem: removed.pcks_thoidiem,
      hanh_dong: 'HUY',
    }, client);
    return { deleted: true, ...impact };
  });
}

module.exports = {
  listChietKhau,
  previewTacDong,
  addChietKhau,
  updateChietKhau,
  removeChietKhau,
};
