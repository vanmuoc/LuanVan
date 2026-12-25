const model = require('../../models/common/publicDetailModel');
const { decodeEntitySlug, encodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const NOT_FOUND_DV = 'Không tìm thấy dịch vụ hoặc dịch vụ chưa được duyệt';
const NOT_FOUND_DTQ = 'Không tìm thấy điểm tham quan hoặc điểm tham quan chưa được duyệt';
const NOT_FOUND_KDL = 'Không tìm thấy khu du lịch';

function notFound(message) {
  return new AppError(ERROR_CODES.NOT_FOUND, 404, message);
}

function addKdlSlug(row) {
  return { ...row, kdl_slug: encodeEntitySlug(row.kdl_ten, row.kdl_ma) };
}

async function getKhuDuLich(slug) {
  const ma = decodeEntitySlug(slug);
  const row = await model.findKhuDuLich(ma);
  if (!row) throw notFound(NOT_FOUND_KDL);
  return { ...addKdlSlug(row), is_preview: false, ly_do: null };
}

function canPreview(row, auth) {
  if (!auth) return false;
  if (auth.role === 'SAN') return true;
  return auth.role === 'KDL' && auth.kdl_ma === row.kdl_ma;
}

async function getDichVu(slug, auth) {
  const ma = decodeEntitySlug(slug);
  const row = await model.findDichVu(ma);
  if (!row) throw notFound(NOT_FOUND_DV);
  const approved = row.ttduyet_ma === 'DA_DUYET';
  if (approved) {
    await model.incrementDichVuView(ma);
    row.dvkdl_luotxem = Number(row.dvkdl_luotxem || 0) + 1;
  } else if (!canPreview(row, auth)) {
    throw notFound(NOT_FOUND_DV);
  }
  return {
    ...addKdlSlug(row),
    dvkdl_slug: encodeEntitySlug(row.dvkdl_ten, row.dvkdl_ma),
    is_preview: !approved,
    ly_do: approved ? null : row.noidung || null,
  };
}

async function getDiemThamQuan(slug, auth) {
  const ma = decodeEntitySlug(slug);
  const row = await model.findDiemThamQuan(ma);
  if (!row) throw notFound(NOT_FOUND_DTQ);
  const approved = row.ttduyet_ma === 'DA_DUYET';
  if (approved) {
    await model.incrementDiemThamQuanView(ma);
    row.dtq_luotxem = Number(row.dtq_luotxem || 0) + 1;
  } else if (!canPreview(row, auth)) {
    throw notFound(NOT_FOUND_DTQ);
  }
  return {
    ...addKdlSlug(row),
    dtq_slug: encodeEntitySlug(row.dtq_ten, row.dtq_ma),
    is_preview: !approved,
    ly_do: approved ? null : row.noidung || null,
  };
}

module.exports = { getKhuDuLich, getDichVu, getDiemThamQuan };
