const incidentModel = require('../../models/common/incidentModel');
const refundModel = require('../../models/common/refundModel');
const sanIncidentModel = require('../../models/common/sanIncidentModel');
const payeeModel = require('../../models/kh/thongTinNhanTienKhModel');
const notification = require('../../shared/services/notificationService');
const { mapRefund, mapIncident, mapPayee } = require('../common/incidentRefundDto');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { toCents } = require('../../shared/utils/money');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const {
  PROOF_STATUSES, notFound, conflict, invalid, decodeToken, loadRefund,
  normalizeStatus, normalizeIncidentStatus, normalizeText,
} = require('../common/refundSupport');

async function listIncidents(query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const params = { trangthai: normalizeIncidentStatus(query.trangthai), q: normalizeText(query.q) };
  const [rows, total] = await Promise.all([
    sanIncidentModel.list(params, limit, offset),
    sanIncidentModel.count(params),
  ]);
  return { items: rows.map(mapIncident), meta: buildMeta(page, pageSize, total) };
}

async function getIncidentDetail(token) {
  const inc = await incidentModel.findDetail(decodeToken(token, 'yêu cầu sự cố'));
  if (!inc) throw notFound('Không tìm thấy yêu cầu sự cố');
  const accounts = await payeeModel.listByKhMa(inc.kh_ma);
  return { ...mapIncident(inc), tai_khoan: accounts.map(mapPayee) };
}

async function resolvePayee(inc, payload, client) {
  if (payload.nhg_ma && payload.ttnt_kh_sotaikhoan) {
    const payee = await payeeModel.findOne(inc.kh_ma, payload.nhg_ma, payload.ttnt_kh_sotaikhoan, client);
    if (!payee) throw invalid('Tài khoản nhận tiền hoàn không thuộc khách hàng', 'ttnt_kh_sotaikhoan');
    return payee;
  }
  const accounts = await payeeModel.listByKhMa(inc.kh_ma, client);
  if (!accounts.length) throw invalid('Khách hàng chưa có tài khoản nhận tiền hoàn', 'ttnt_kh_sotaikhoan');
  return accounts[0];
}

/** Sàn thẩm định sự cố: từ chối hoặc chấp thuận và tự lập phiếu hoàn CHO_CHUYEN_TIEN. */
async function decideIncident(token, payload) {
  const ycMa = decodeToken(token, 'yêu cầu sự cố');
  return withTransaction(async (client) => {
    const locked = await sanIncidentModel.lockIncident(ycMa, client);
    if (!locked) throw notFound('Không tìm thấy yêu cầu sự cố');
    const inc = await incidentModel.findDetail(ycMa, client);
    if (!inc) throw notFound('Không tìm thấy yêu cầu sự cố');
    if (locked.ycxlsc_kdl_trangthaixuly || inc.ycxlsc_kdl_trangthaixuly) throw conflict('Yêu cầu sự cố đã được xử lý');
    if (!payload.chap_nhan) {
      await sanIncidentModel.markProcessed(ycMa, client);
      const note = payload.ghi_chu || 'Sàn đã xem xét và từ chối hoàn tiền cho sự cố này';
      await notification.notifyKh({ kh_ma: inc.kh_ma, ten: 'Yêu cầu sự cố bị từ chối', noidung: note }, client);
      await notification.notifyKdl({ kdl_ma: inc.kdl_ma, ten: 'Sàn từ chối yêu cầu hoàn tiền sự cố', noidung: note }, client);
      return { da_xu_ly: true, hoan_tien: null };
    }
    const payee = await resolvePayee(inc, payload, client);
    await refundModel.lockSub(inc.hd_kdl_ma, inc.kdl_ma, client);
    const total = toCents(await refundModel.sumBySub(inc.hd_kdl_ma, inc.kdl_ma, client)) + toCents(payload.so_tien_hoan);
    if (total > toCents(inc.hdtkdl_tongtienthanhtoan)) {
      throw invalid('Tổng tiền hoàn vượt quá số tiền khách đã thanh toán cho Khu du lịch', 'so_tien_hoan');
    }
    const ma = await nextCode('HTKDL', 'hoantien_kdl', 'ht_kdl_ma', 6, client);
    await refundModel.insert({
      ma, ten: `Hoàn tiền sự cố - ${inc.kdl_ten}`, mota: inc.ycxlsc_kdl_ten, sotien: payload.so_tien_hoan,
      hd_kdl_ma: inc.hd_kdl_ma, kdl_ma: inc.kdl_ma, kh_ma: inc.kh_ma,
      nhg_ma: payee.nhg_ma, ttnt_kh_sotaikhoan: payee.ttnt_kh_sotaikhoan, ycxlsc_kdl_ma: ycMa,
    }, client);
    await sanIncidentModel.markProcessed(ycMa, client);
    await notification.notifyKdl({
      kdl_ma: inc.kdl_ma, ten: 'Sàn yêu cầu chuyển tiền hoàn cho khách',
      noidung: `Phiếu hoàn ${payload.so_tien_hoan}đ cho ${inc.kh_ten}. Vui lòng chuyển khoản và tải lên minh chứng.`,
    }, client);
    await notification.notifyKh({
      kh_ma: inc.kh_ma, ten: 'Yêu cầu sự cố được chấp thuận',
      noidung: `Sàn đã chấp thuận hoàn ${payload.so_tien_hoan}đ. Vui lòng chờ KDL chuyển tiền và xác nhận.`,
    }, client);
    return { da_xu_ly: true, hoan_tien: mapRefund(await loadRefund(ma, client)) };
  });
}

async function listRefunds(query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const params = { trangthai: normalizeStatus(query.trangthai), q: normalizeText(query.q) };
  const [rows, total] = await Promise.all([
    refundModel.listForSan(params, limit, offset),
    refundModel.countForSan(params),
  ]);
  return { items: rows.map(mapRefund), meta: buildMeta(page, pageSize, total) };
}

/** Sàn trực tiếp chuyển hoàn thay KDL (nguoichuyen = 'SAN'). */
async function saveSanProof(htToken, payload) {
  return withTransaction(async (client) => {
    const row = await loadRefund(decodeToken(htToken, 'phiếu hoàn tiền'), client, true);
    if (!PROOF_STATUSES.has(row.ht_kdl_trangthai)) {
      throw conflict('Chỉ lưu minh chứng khi phiếu đang chờ chuyển tiền hoặc khách khiếu nại');
    }
    await refundModel.setProof(row.ht_kdl_ma, {
      nguoi_chuyen: 'SAN', hinh_anh: payload.ht_kdl_hinhanh, ghichu: payload.ht_kdl_ghichuchuyen,
    }, client);
    await notification.notifyKh({
      kh_ma: row.kh_ma, ten: 'Sàn đã chuyển tiền hoàn',
      noidung: `Sàn đã chuyển ${row.ht_kdl_sotienhoan}đ. Vui lòng kiểm tra biên lai và xác nhận đã nhận tiền.`,
      images: [payload.ht_kdl_hinhanh],
    }, client);
    return { refund: mapRefund(await loadRefund(row.ht_kdl_ma, client)) };
  });
}

async function resolveDispute(token, payload) {
  const ma = decodeToken(token, 'phiếu hoàn tiền');
  return withTransaction(async (client) => {
    const row = await loadRefund(ma, client, true);
    if (row.ht_kdl_trangthai !== 'KHIEU_NAI_CHUA_NHAN') throw conflict('Chỉ phân xử phiếu đang bị khách khiếu nại');
    if (payload.ket_luan === 'CHAP_NHAN') await refundModel.resolveAccept(ma, payload.ghi_chu, client);
    else await refundModel.requestNewProof(ma, payload.ghi_chu, client);
    const accept = payload.ket_luan === 'CHAP_NHAN';
    await notification.notifyKh({
      kh_ma: row.kh_ma, ten: 'Sàn đã phân xử khiếu nại hoàn tiền',
      noidung: accept ? 'Sàn xác nhận biên lai hợp lệ, phiếu hoàn đã hoàn tất.'
        : `Sàn yêu cầu KDL chuyển lại tiền. ${payload.ghi_chu || ''}`,
    }, client);
    await notification.notifyKdl({
      kdl_ma: row.kdl_ma, ten: 'Kết quả phân xử khiếu nại hoàn tiền',
      noidung: accept ? 'Biên lai hợp lệ, phiếu hoàn đã hoàn tất.'
        : `Vui lòng chuyển lại và cập nhật minh chứng mới. ${payload.ghi_chu || ''}`,
    }, client);
    return { refund: mapRefund(await loadRefund(ma, client)) };
  });
}

module.exports = {
  listIncidents, getIncidentDetail, decideIncident, listRefunds, saveSanProof, resolveDispute,
};
