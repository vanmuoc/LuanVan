const model = require('../../models/common/publicDetailModel');
const { decodeEntitySlug, encodeEntitySlug } = require('../../shared/utils/slugToken');
const { calcMarkupPrice } = require('../../shared/utils/money');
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

function shapePolicy(policy) {
  if (!policy) return null;
  return {
    ten: policy.ten,
    mo_ta: policy.mo_ta || null,
    phan_tram: Number(policy.phan_tram),
    thoi_gian_doi: policy.thoi_gian_doi == null ? null : Number(policy.thoi_gian_doi),
    ap_dung_tu: policy.ap_dung_tu || null,
  };
}

function withPolicy(row) {
  return { ...row, chinh_sach_huy: shapePolicy(row.chinh_sach_huy) };
}

/**
 * Chuyển giá lưu trong DB (giá KDL nhận) sang giá hiển thị cho khách (net + phí sàn).
 * Khách vãng lai / KH tuyệt đối không nhận được giá gốc KDL nhận hay % phí sàn.
 */
function formatPricesForViewer(row, includeBreakdown) {
  const feePct = row.pcks_phantram ?? '0';
  const bangGia = Array.isArray(row.bang_gia)
    ? row.bang_gia.map((item) => {
        const m = calcMarkupPrice(item.gia, feePct);
        if (includeBreakdown) {
          return {
            ...item,
            gia: m.gia_khach,
            gia_kdl_nhan: m.gia_kdl_nhan,
            phi_san: m.phi_san,
          };
        }
        return { ...item, gia: m.gia_khach };
      })
    : [];
  const next = { ...row, bang_gia: bangGia };
  if (!includeBreakdown) delete next.pcks_phantram;
  return next;
}

async function getKhuDuLich(slug) {
  const ma = decodeEntitySlug(slug);
  const row = await model.findKhuDuLich(ma);
  if (!row) throw notFound(NOT_FOUND_KDL);
  return { ...addKdlSlug(withPolicy(row)), is_preview: false, ly_do: null };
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
  const privileged = canPreview(row, auth);
  if (approved) {
    await model.incrementDichVuView(ma);
    row.dvkdl_luotxem = Number(row.dvkdl_luotxem || 0) + 1;
  } else if (!privileged) {
    throw notFound(NOT_FOUND_DV);
  }
  const shaped = withPolicy(formatPricesForViewer(row, privileged));
  return {
    ...addKdlSlug(shaped),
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
  const privileged = canPreview(row, auth);
  if (approved) {
    await model.incrementDiemThamQuanView(ma);
    row.dtq_luotxem = Number(row.dtq_luotxem || 0) + 1;
  } else if (!privileged) {
    throw notFound(NOT_FOUND_DTQ);
  }
  const shaped = withPolicy(formatPricesForViewer(row, privileged));
  return {
    ...addKdlSlug(shaped),
    dtq_slug: encodeEntitySlug(row.dtq_ten, row.dtq_ma),
    is_preview: !approved,
    ly_do: approved ? null : row.noidung || null,
  };
}

module.exports = { getKhuDuLich, getDichVu, getDiemThamQuan };
