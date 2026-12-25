const model = require('../../models/san/sanBaseCatalogModel');
const codeGenerator = require('../../shared/utils/codeGenerator');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

// Mỗi mục danh mục gốc dùng chung 1 luồng CRUD; tên hàm model để dạng chuỗi
// nhằm giữ nguyên khả năng thay thế (mock) khi kiểm thử.
const DEFS = Object.freeze({
  doi_tuong_ve: {
    label: 'Đối tượng vé',
    prefix: 'DTV',
    table: 'doi_tuong_ve',
    column: 'dtv_ma',
    nameField: 'dtv_ten',
    list: 'listDoiTuongVe',
    byTen: 'findDoiTuongVeByTen',
    insert: 'insertDoiTuongVe',
    update: 'updateDoiTuongVe',
    remove: 'deleteDoiTuongVe',
  },
  ngan_hang: {
    label: 'Ngân hàng',
    prefix: 'NHG',
    table: 'nganhang',
    column: 'nhg_ma',
    nameField: 'nhg_ten',
    list: 'listNganHang',
    byTen: 'findNganHangByTen',
    insert: 'insertNganHang',
    update: 'updateNganHang',
    remove: 'deleteNganHang',
  },
  loai_dich_vu: {
    label: 'Loại dịch vụ',
    prefix: 'LDV',
    table: 'loaidichvukdl',
    column: 'ldvkql_ma',
    nameField: 'ldvkql_ten',
    list: 'listLoaiDichVu',
    byTen: 'findLoaiDichVuByTen',
    insert: 'insertLoaiDichVu',
    update: 'updateLoaiDichVu',
    remove: 'deleteLoaiDichVu',
  },
  loai_diem_tham_quan: {
    label: 'Loại điểm tham quan',
    prefix: 'LDTQ',
    table: 'loaidiemthamquan',
    column: 'ldtq_ma',
    nameField: 'ldtq_ten',
    list: 'listLoaiDiemThamQuan',
    byTen: 'findLoaiDiemThamQuanByTen',
    insert: 'insertLoaiDiemThamQuan',
    update: 'updateLoaiDiemThamQuan',
    remove: 'deleteLoaiDiemThamQuan',
  },
});

function defOf(kind) {
  const def = DEFS[kind];
  if (!def) throw new AppError(ERROR_CODES.NOT_FOUND, 404, 'Danh mục không hợp lệ');
  return def;
}

function duplicate(def, ten) {
  return new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, `${def.label} "${ten}" đã tồn tại`);
}

async function list(kind) {
  return model[defOf(kind).list]();
}

async function create(kind, payload) {
  const def = defOf(kind);
  if (await model[def.byTen](payload[def.nameField], null)) throw duplicate(def, payload[def.nameField]);
  const ma = await codeGenerator.nextCode(def.prefix, def.table, def.column);
  return model[def.insert](ma, payload);
}

async function update(kind, ma, payload) {
  const def = defOf(kind);
  if (await model[def.byTen](payload[def.nameField], ma)) throw duplicate(def, payload[def.nameField]);
  const updated = await model[def.update](ma, payload);
  if (!updated) throw new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${def.label.toLowerCase()}`);
  return updated;
}

async function remove(kind, ma) {
  const def = defOf(kind);
  try {
    const affected = await model[def.remove](ma);
    if (!affected) throw new AppError(ERROR_CODES.NOT_FOUND, 404, `Không tìm thấy ${def.label.toLowerCase()}`);
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err && err.code === '23503') {
      throw new AppError(
        ERROR_CODES.FK_CONSTRAINT,
        409,
        `${def.label} đang được dữ liệu khác tham chiếu, không thể xóa`
      );
    }
    throw err;
  }
  return { deleted: true };
}

module.exports = { list, create, update, remove, DEFS };
