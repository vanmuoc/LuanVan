const refundModel = require('../../models/common/refundModel');
const notification = require('../../shared/services/notificationService');
const { mapRefund } = require('../common/incidentRefundDto');
const { withTransaction } = require('../../shared/utils/tx');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const {
  PROOF_STATUSES, conflict, forbidden, decodeToken, loadRefund, normalizeStatus,
} = require('../common/refundSupport');

async function listKdlRefunds(kdlMa, query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const params = { trangthai: normalizeStatus(query.trangthai) };
  const [rows, total] = await Promise.all([
    refundModel.listForKdl(kdlMa, params, limit, offset),
    refundModel.countForKdl(kdlMa, params),
  ]);
  return { items: rows.map(mapRefund), meta: buildMeta(page, pageSize, total) };
}

/** KDL lưu ảnh biên lai đã chuyển khoản cho khách (bắt buộc ảnh) → CHO_KHACH_XAC_NHAN. */
async function saveKdlProof(kdlMa, htToken, payload) {
  return withTransaction(async (client) => {
    const row = await loadRefund(decodeToken(htToken, 'phiếu hoàn tiền'), client, true);
    if (row.kdl_ma !== kdlMa) throw forbidden('Phiếu hoàn tiền không thuộc Khu du lịch của bạn');
    if (!PROOF_STATUSES.has(row.ht_kdl_trangthai)) {
      throw conflict('Chỉ lưu minh chứng khi phiếu đang chờ chuyển tiền hoặc khách khiếu nại');
    }
    await refundModel.setProof(row.ht_kdl_ma, {
      nguoi_chuyen: 'KDL', hinh_anh: payload.ht_kdl_hinhanh, ghichu: payload.ht_kdl_ghichuchuyen,
    }, client);
    await notification.notifyKh({
      kh_ma: row.kh_ma, ten: 'KDL đã chuyển tiền hoàn',
      noidung: `KDL đã chuyển ${row.ht_kdl_sotienhoan}đ. Vui lòng kiểm tra biên lai và xác nhận đã nhận tiền.`,
      images: [payload.ht_kdl_hinhanh],
    }, client);
    return { refund: mapRefund(await loadRefund(row.ht_kdl_ma, client)) };
  });
}

module.exports = { listKdlRefunds, saveKdlProof };
