const model = require('../../models/san/sanNganhChietKhauModel');
const codeGenerator = require('../../shared/utils/codeGenerator');
const { unlinkIfReplaced, unlinkLocalUpload } = require('../../shared/utils/uploadFiles');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const NOT_FOUND_MSG = 'Không tìm thấy ngành dịch vụ';
const PARENT_LEAF_MSG =
  'Ngành cha đang là ngành lá có biểu phí/sản phẩm, không thể thêm ngành con';

function conflict(message) {
  return new AppError(ERROR_CODES.CONFLICT, 409, message);
}

function validation(message) {
  return new AppError(ERROR_CODES.VALIDATION_ERROR, 422, message);
}

async function listTree() {
  const list = await model.listNganh();
  return list.map((node) => ({
    ...node,
    so_con: node.so_con,
    is_leaf: node.so_con === 0,
    pcks_phantram_hien_hanh: node.pcks_phantram,
    pcks_thoidiem_hien_hanh: node.pcks_thoidiem,
  }));
}

async function assertParentCanHaveChildren(ndvMaCha) {
  const parent = await model.findNganh(ndvMaCha);
  if (!parent) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Ngành dịch vụ cha không tồn tại');
  const usage = await model.countUsage(ndvMaCha);
  if (usage.so_phi > 0 || usage.so_dv > 0 || usage.so_dtq > 0) throw conflict(PARENT_LEAF_MSG);
  return parent;
}

async function create(payload) {
  if (await model.findNganhByTen(payload.ndv_ten, null)) {
    throw conflict(`Ngành dịch vụ "${payload.ndv_ten}" đã tồn tại`);
  }
  if (payload.ndv_ma_cha) await assertParentCanHaveChildren(payload.ndv_ma_cha);
  const ma = await codeGenerator.nextCode('NDV', 'nganhdichvu', 'ndv_ma');
  return model.insertNganh(ma, payload);
}

async function update(ma, payload) {
  const current = await model.findNganh(ma);
  if (!current) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND_MSG);

  if (payload.ndv_ma_cha) {
    if (payload.ndv_ma_cha === ma) {
      throw validation('Ngành cha không được trùng với chính ngành dịch vụ đang sửa');
    }
    const descendants = await model.listDescendants(ma);
    if (descendants.includes(payload.ndv_ma_cha)) {
      throw validation('Không thể chọn ngành con làm ngành cha vì sẽ tạo vòng lặp cây phân cấp');
    }
    await assertParentCanHaveChildren(payload.ndv_ma_cha);
  }

  if (await model.findNganhByTen(payload.ndv_ten, ma)) {
    throw conflict(`Ngành dịch vụ "${payload.ndv_ten}" đã tồn tại`);
  }
  const updated = await model.updateNganh(ma, payload);
  if (!updated) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND_MSG);
  unlinkIfReplaced(current.ndv_icon, updated.ndv_icon);
  return updated;
}

async function remove(ma) {
  const current = await model.findNganh(ma);
  if (!current) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND_MSG);
  if ((await model.countChildren(ma)) > 0) {
    throw conflict('Ngành dịch vụ đang có ngành con, không thể xóa');
  }
  const usage = await model.countUsage(ma);
  if (usage.so_phi > 0 || usage.so_dv > 0 || usage.so_dtq > 0) {
    throw conflict('Ngành dịch vụ đã có biểu phí hoặc sản phẩm đang sử dụng, không thể xóa');
  }
  await model.deleteNganh(ma);
  unlinkLocalUpload(current.ndv_icon);
  return { deleted: true };
}

async function listChietKhau(ndvMa) {
  const current = await model.findNganh(ndvMa);
  if (!current) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND_MSG);
  return model.listChietKhau(ndvMa);
}

async function addChietKhau(ndvMa, pcks_phantram, stmdtdlMa) {
  const current = await model.findNganh(ndvMa);
  if (!current) throw new AppError(ERROR_CODES.NOT_FOUND, 404, NOT_FOUND_MSG);
  if ((await model.countChildren(ndvMa)) > 0) {
    throw validation('Chỉ ngành lá (không có ngành con) mới được cấu hình % chiết khấu sàn');
  }
  const record = await model.insertChietKhau(ndvMa, stmdtdlMa, pcks_phantram);
  return { ...record, is_leaf: true };
}

module.exports = { listTree, create, update, remove, listChietKhau, addChietKhau };
