const incidentModel = require('../../models/common/incidentModel');
const refundModel = require('../../models/common/refundModel');
const payeeModel = require('../../models/kh/thongTinNhanTienKhModel');
const notification = require('../../shared/services/notificationService');
const { mapRefund, mapIncident, groupByKdl } = require('./incidentRefundDto');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const {
  REPORT_STATUSES, notFound, conflict, invalid, decodeToken, loadRefund, loadOwnedRefund,
  normalizeIncidentStatus,
} = require('./refundSupport');

const DAY_MS = 72 * 60 * 60 * 1000;

/** KH báo sự cố trên 1 phần đơn đã thanh toán/hoàn thành kèm ảnh và tài khoản nhận hoàn. */
async function reportIncident(khMa, payload, files = []) {
  if (!files.length) throw invalid('Vui lòng tải lên ít nhất 1 ảnh minh chứng sự cố', 'hinh_anh');
  const hdMa = decodeToken(payload.hd_token, 'hóa đơn');
  const kdlMa = decodeToken(payload.kdl_slug, 'khu du lịch');
  return withTransaction(async (client) => {
    const sub = await incidentModel.findOwnedSub(hdMa, kdlMa, khMa, client);
    if (!sub) throw notFound('Không tìm thấy phần đơn của Khu du lịch');
    const status = await incidentModel.latestSubStatus(hdMa, kdlMa, client);
    if (!REPORT_STATUSES.has(status)) throw conflict('Chỉ báo sự cố cho phần đơn đã thanh toán hoặc đã hoàn thành');
    const payee = await payeeModel.findOne(khMa, payload.nhg_ma, payload.ttnt_kh_sotaikhoan, client);
    if (!payee) throw invalid('Tài khoản nhận tiền hoàn không thuộc tài khoản của bạn', 'ttnt_kh_sotaikhoan');
    if (await incidentModel.hasOpenIncident(hdMa, kdlMa, client)) throw conflict('Phần đơn này đang có sự cố chờ Sàn xử lý');
    const ma = await nextCode('YCSC', 'yeucauxulysuco_dtq', 'ycxlsc_kdl_ma', 6, client);
    await incidentModel.insertIncident({
      ma, ten: payload.ycxlsc_kdl_ten, mota: payload.ycxlsc_kdl_mota, hd_kdl_ma: hdMa, kdl_ma: kdlMa,
    }, client);
    for (let i = 0; i < files.length; i += 1) {
      const pma = await nextCode('MCSC', 'minhchungsuco_ha_kdl', 'mcsc_kdl_ma', 6, client);
      await incidentModel.insertProof({
        ma: pma, ten: `Minh chứng ${i + 1}`, hinh_anh: files[i], mota: null, ycxlsc_kdl_ma: ma,
      }, client);
    }
    await notification.notifySan({
      ten: 'Khách báo sự cố đơn hàng',
      noidung: `${sub.kh_ten} báo sự cố tại ${sub.kdl_ten}: ${payload.ycxlsc_kdl_ten}`,
      images: files,
    }, client);
    await notification.notifyKdl({
      kdl_ma: kdlMa, ten: 'Khách báo sự cố đơn hàng', noidung: `${sub.kh_ten} báo sự cố: ${payload.ycxlsc_kdl_ten}`,
    }, client);
    return { su_co: mapIncident(await incidentModel.findDetail(ma, client)) };
  });
}

async function listMyIncidents(khMa, query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const params = { trangthai: normalizeIncidentStatus(query.trangthai) };
  const [rows, total] = await Promise.all([
    incidentModel.listForKh(khMa, params, limit, offset),
    incidentModel.countForKh(khMa, params),
  ]);
  return { items: rows.map(mapIncident), meta: buildMeta(page, pageSize, total) };
}

async function confirmRefund(khMa, htToken) {
  return withTransaction(async (client) => {
    const row = await loadOwnedRefund(khMa, htToken, client);
    if (row.ht_kdl_trangthai !== 'CHO_KHACH_XAC_NHAN') throw conflict('Phiếu hoàn tiền không ở trạng thái chờ khách xác nhận');
    await refundModel.confirm(row.ht_kdl_ma, client);
    await notification.notifyKdl({
      kdl_ma: row.kdl_ma, ten: 'Khách đã xác nhận nhận tiền hoàn',
      noidung: `${row.kh_ten} đã xác nhận nhận ${row.ht_kdl_sotienhoan}đ`,
    }, client);
    await notification.notifySan({
      ten: 'Khách xác nhận nhận tiền hoàn',
      noidung: `Phiếu hoàn ${row.ht_kdl_sotienhoan}đ của ${row.kh_ten} tại ${row.kdl_ten} đã hoàn tất`,
    }, client);
    return { refund: mapRefund(await loadRefund(row.ht_kdl_ma, client)) };
  });
}

async function disputeRefund(khMa, htToken, lyDo) {
  return withTransaction(async (client) => {
    const row = await loadOwnedRefund(khMa, htToken, client);
    if (row.ht_kdl_trangthai !== 'CHO_KHACH_XAC_NHAN') throw conflict('Chỉ khiếu nại được phiếu đang chờ khách xác nhận');
    await refundModel.dispute(row.ht_kdl_ma, lyDo, client);
    await notification.notifySan({
      ten: 'Khách khiếu nại chưa nhận tiền hoàn',
      noidung: `${row.kh_ten} khiếu nại phiếu hoàn ${row.ht_kdl_sotienhoan}đ tại ${row.kdl_ten}: ${lyDo}`,
    }, client);
    await notification.notifyKdl({
      kdl_ma: row.kdl_ma, ten: 'Khách khiếu nại chưa nhận tiền hoàn', noidung: lyDo,
    }, client);
    return { refund: mapRefund(await loadRefund(row.ht_kdl_ma, client)) };
  });
}

/** Timer 72 giờ: phiếu chờ khách xác nhận quá hạn thì tự chốt DA_HOAN_TIEN. */
async function autoConfirmRefundsAfter72Hours() {
  const rows = await refundModel.listExpiredForAuto();
  let daChot = 0;
  for (const row of rows) {
    try {
      const done = await withTransaction(async (client) => {
        const cur = await loadRefund(row.ht_kdl_ma, client, true);
        if (cur.ht_kdl_trangthai !== 'CHO_KHACH_XAC_NHAN') return false;
        if (Date.now() < new Date(cur.ht_kdl_thoidiemchuyen).getTime() + DAY_MS) return false;
        await refundModel.confirm(cur.ht_kdl_ma, client);
        await notification.notifyKdl({
          kdl_ma: cur.kdl_ma, ten: 'Tự động hoàn tất hoàn tiền sau 72 giờ',
          noidung: `Phiếu hoàn ${cur.ht_kdl_sotienhoan}đ của ${cur.kh_ten} đã tự chốt.`,
        }, client);
        await notification.notifySan({
          ten: 'Tự động hoàn tất hoàn tiền sau 72 giờ',
          noidung: `Phiếu hoàn ${cur.ht_kdl_sotienhoan}đ của ${cur.kh_ten} tại ${cur.kdl_ten} đã tự chốt.`,
        }, client);
        return true;
      });
      if (done) daChot += 1;
    } catch (err) {
      console.error('[BACKEND] Lỗi tự chốt hoàn tiền 72h:', err.message);
    }
  }
  return { da_chot: daChot };
}

/** Gom phiếu hoàn + sự cố theo KDL để nhúng vào DTO chi tiết đơn. */
async function loadOrderExtras(hdMa, client) {
  const [refunds, incidents] = await Promise.all([
    refundModel.listForOrder(hdMa, client),
    incidentModel.listForOrder(hdMa, client),
  ]);
  const refundMap = groupByKdl(refunds);
  const incidentMap = groupByKdl(incidents);
  return (kdlMa) => ({
    hoan_tien: (refundMap.get(kdlMa) || []).map(mapRefund),
    su_co: (incidentMap.get(kdlMa) || []).map(mapIncident),
  });
}

module.exports = {
  reportIncident, listMyIncidents, confirmRefund, disputeRefund,
  autoConfirmRefundsAfter72Hours, loadOrderExtras,
};
