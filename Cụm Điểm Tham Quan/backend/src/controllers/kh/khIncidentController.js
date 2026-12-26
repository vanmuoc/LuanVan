const service = require('../../services/common/incidentRefundService');
const { ok, created } = require('../../shared/http/respond');

async function list(req, res) {
  return ok(res, await service.listMyIncidents(req.auth.kh_ma, req.query));
}

async function report(req, res) {
  const files = (req.files || []).map((f) => f._publicUrl).filter(Boolean);
  const data = await service.reportIncident(req.auth.kh_ma, req.body, files);
  return created(res, data, 'Đã gửi yêu cầu xử lý sự cố');
}

async function confirm(req, res) {
  const data = await service.confirmRefund(req.auth.kh_ma, req.params.htToken);
  return ok(res, data, 'Đã xác nhận nhận tiền hoàn');
}

async function dispute(req, res) {
  const data = await service.disputeRefund(req.auth.kh_ma, req.params.htToken, req.body.ly_do);
  return ok(res, data, 'Đã gửi khiếu nại chưa nhận tiền');
}

module.exports = { list, report, confirm, dispute };
