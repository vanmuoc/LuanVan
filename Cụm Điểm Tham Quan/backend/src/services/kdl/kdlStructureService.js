const model = require('../../models/kdl/kdlStructureModel');
const codeGenerator = require('../../shared/utils/codeGenerator');
const notificationService = require('../../shared/services/notificationService');
const { unlinkIfReplaced, unlinkLocalUpload } = require('../../shared/utils/uploadFiles');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const LOAI_LABEL = Object.freeze({
  NGANH_DV: 'Ngành dịch vụ',
  LOAI_DV: 'Loại dịch vụ',
  LOAI_DTQ: 'Loại điểm tham quan',
  DOI_TUONG_VE: 'Đối tượng vé',
});

const DEFS = Object.freeze({
  khu_dich_vu: {
    label: 'Khu dịch vụ',
    prefix: 'KDV',
    table: 'khudichvu',
    column: 'kdv_ma',
    nameField: 'kdv_ten',
    list: 'listKhuDichVu',
    find: 'findKhuDichVu',
    byTen: 'findKhuDichVuByTen',
    insert: 'insertKhuDichVu',
    update: 'updateKhuDichVu',
    remove: 'deleteKhuDichVu',
    countRefs: 'countKhuDichVuRefs',
  },
  danh_muc_dv: {
    label: 'Danh mục dịch vụ',
    prefix: 'DMDV',
    table: 'danhmucdv_kdl',
    column: 'dmdvkdl_ma',
    nameField: 'dmdvkdl_ten',
    mediaField: 'dmdvkdl_icon',
    list: 'listDanhMucDv',
    find: 'findDanhMucDv',
    byTen: 'findDanhMucDvByTen',
    insert: 'insertDanhMucDv',
    update: 'updateDanhMucDv',
    remove: 'deleteDanhMucDv',
    countRefs: 'countDanhMucDvRefs',
  },
  danh_muc_dtq: {
    label: 'Danh mục điểm tham quan',
    prefix: 'DMDTQ',
    table: 'danhmucdiemthamquan',
    column: 'dmdtq_ma',
    nameField: 'dmdtq_ten',
    mediaField: 'dmdtq_icon',
    list: 'listDanhMucDtq',
    find: 'findDanhMucDtq',
    byTen: 'findDanhMucDtqByTen',
    insert: 'insertDanhMucDtq',
    update: 'updateDanhMucDtq',
    remove: 'deleteDanhMucDtq',
    countRefs: 'countDanhMucDtqRefs',
  },
});

function defOf(kind) {
  const def = DEFS[kind];
  if (!def) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Nhóm cấu hình không hợp lệ');
  return def;
}

function notFound(def) {
  return new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${def.label.toLowerCase()}`);
}

async function listGroup(kind, kdlMa) {
  return model[defOf(kind).list](kdlMa);
}

async function create(kind, kdlMa, payload) {
  const def = defOf(kind);
  if (await model[def.byTen](kdlMa, payload[def.nameField], null)) {
    throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, `${def.label} "${payload[def.nameField]}" đã tồn tại`);
  }
  const ma = await codeGenerator.nextCode(def.prefix, def.table, def.column);
  return model[def.insert](ma, kdlMa, payload);
}

async function update(kind, kdlMa, ma, payload) {
  const def = defOf(kind);
  const current = await model[def.find](ma, kdlMa);
  if (!current) throw notFound(def);
  if (await model[def.byTen](kdlMa, payload[def.nameField], ma)) {
    throw new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, `${def.label} "${payload[def.nameField]}" đã tồn tại`);
  }
  const updated = await model[def.update](ma, kdlMa, payload);
  if (!updated) throw notFound(def);
  if (def.mediaField) unlinkIfReplaced(current[def.mediaField], updated[def.mediaField]);
  return updated;
}

async function remove(kind, kdlMa, ma) {
  const def = defOf(kind);
  const current = await model[def.find](ma, kdlMa);
  if (!current) throw notFound(def);
  const refs = await model[def.countRefs](ma);

  if (kind === 'khu_dich_vu') {
    if (refs.so_dtq > 0) throw new AppError(ERROR_CODES.CONFLICT, 409, 'Khu dịch vụ đang được điểm tham quan sử dụng, không thể xóa');
    if (refs.so_dv_chi_con > 0) throw new AppError(ERROR_CODES.CONFLICT, 409, 'Khu dịch vụ là khu duy nhất của một dịch vụ, không thể xóa');
  } else {
    const used = kind === 'danh_muc_dv' ? refs.so_dv : refs.so_dtq;
    if (used > 0) {
      throw new AppError(ERROR_CODES.FK_CONSTRAINT, 409, `${def.label} đang chứa sản phẩm, không thể xóa`);
    }
  }

  try {
    const affected = await model[def.remove](ma, kdlMa);
    if (!affected) throw notFound(def);
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err && err.code === '23503') {
      throw new AppError(ERROR_CODES.FK_CONSTRAINT, 409, `${def.label} đang được dữ liệu khác tham chiếu, không thể xóa`);
    }
    throw err;
  }
  if (def.mediaField) unlinkLocalUpload(current[def.mediaField]);
  return { deleted: true };
}

async function deXuatDanhMuc(kdlMa, payload, uploaded = {}) {
  const kdl = await model.findKdlProfile(kdlMa);
  if (!kdl) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Không tìm thấy khu du lịch');
  const label = LOAI_LABEL[payload.loai_de_xuat];
  const ten = `[Đề xuất danh mục] ${label} - ${payload.ten_de_xuat}`;
  const moTa = payload.mo_ta ? `Mô tả: ${payload.mo_ta}` : 'Không kèm mô tả.';
  const noidung = `KDL ${kdl.kdl_ten} (${kdl.kdl_email || 'chưa cập nhật email'}) đề xuất bổ sung ${label.toLowerCase()} "${payload.ten_de_xuat}". ${moTa}`;
  const files = (uploaded.files || []).map((f) => f._publicUrl).filter(Boolean);
  const images = (uploaded.images || []).map((f) => ({ link: f._publicUrl, mota: f._decodedName || null }));
  const tbs_ma = await notificationService.notifySan({ ten, noidung, files, images });
  return { tbs_ma, files, images, message: 'Đã gửi đề xuất danh mục tới Admin Sàn' };
}

module.exports = {
  listKhuDichVu: (kdlMa) => listGroup('khu_dich_vu', kdlMa),
  createKhuDichVu: (kdlMa, payload) => create('khu_dich_vu', kdlMa, payload),
  updateKhuDichVu: (kdlMa, ma, payload) => update('khu_dich_vu', kdlMa, ma, payload),
  deleteKhuDichVu: (kdlMa, ma) => remove('khu_dich_vu', kdlMa, ma),
  listDanhMucDv: (kdlMa) => listGroup('danh_muc_dv', kdlMa),
  createDanhMucDv: (kdlMa, payload) => create('danh_muc_dv', kdlMa, payload),
  updateDanhMucDv: (kdlMa, ma, payload) => update('danh_muc_dv', kdlMa, ma, payload),
  deleteDanhMucDv: (kdlMa, ma) => remove('danh_muc_dv', kdlMa, ma),
  listDanhMucDtq: (kdlMa) => listGroup('danh_muc_dtq', kdlMa),
  createDanhMucDtq: (kdlMa, payload) => create('danh_muc_dtq', kdlMa, payload),
  updateDanhMucDtq: (kdlMa, ma, payload) => update('danh_muc_dtq', kdlMa, ma, payload),
  deleteDanhMucDtq: (kdlMa, ma) => remove('danh_muc_dtq', kdlMa, ma),
  deXuatDanhMuc,
};
