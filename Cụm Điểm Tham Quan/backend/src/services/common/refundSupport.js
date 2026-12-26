const refundModel = require('../../models/common/refundModel');
const { decodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const REFUND_STATUSES = new Set(['CHO_CHUYEN_TIEN', 'CHO_KHACH_XAC_NHAN', 'KHIEU_NAI_CHUA_NHAN', 'DA_HOAN_TIEN']);
const PROOF_STATUSES = new Set(['CHO_CHUYEN_TIEN', 'KHIEU_NAI_CHUA_NHAN']);
const REPORT_STATUSES = new Set(['DA_THANH_TOAN', 'HOAN_THANH']);

const notFound = (msg) => new AppError(ERROR_CODES.NOT_FOUND, 404, msg);
const conflict = (msg) => new AppError(ERROR_CODES.CONFLICT, 409, msg);
const forbidden = (msg) => new AppError(ERROR_CODES.FORBIDDEN, 403, msg);
const invalid = (msg, field) => new AppError(ERROR_CODES.VALIDATION_ERROR, 422, msg, [{ field, message: msg }]);

function decodeToken(token, label) {
  try {
    return decodeEntitySlug(token);
  } catch (_) {
    throw notFound(`Không tìm thấy ${label}`);
  }
}

async function loadRefund(ma, client, forUpdate = false) {
  if (forUpdate) await refundModel.lock(ma, client);
  const row = await refundModel.find(ma, client);
  if (!row) throw notFound('Không tìm thấy phiếu hoàn tiền');
  return row;
}

async function loadOwnedRefund(khMa, htToken, client) {
  const row = await loadRefund(decodeToken(htToken, 'phiếu hoàn tiền'), client, true);
  if (row.kh_ma !== khMa) throw forbidden('Phiếu hoàn tiền không thuộc tài khoản của bạn');
  return row;
}

const normalizeStatus = (v) => (REFUND_STATUSES.has(String(v || '').trim()) ? String(v).trim() : null);
const normalizeIncidentStatus = (v) => (['chua', 'da'].includes(String(v || '').trim()) ? String(v).trim() : null);
const normalizeText = (v) => String(v || '').trim() || null;

module.exports = {
  REFUND_STATUSES, PROOF_STATUSES, REPORT_STATUSES,
  notFound, conflict, forbidden, invalid,
  decodeToken, loadRefund, loadOwnedRefund,
  normalizeStatus, normalizeIncidentStatus, normalizeText,
};
