const service = require('../../services/common/settlementService');
const sepay = require('../../services/common/sepayWebhookService');
const { ok, created } = require('../../shared/http/respond');

const overview = async (req, res) => ok(res, await service.getSanSubsidy(req.query));
const create = async (req, res) => created(
  res, await service.createSubsidyTicket(req.auth?.stmdtdl_ma, req.body), 'Đã tạo phiếu trợ giá KDL'
);
const cancel = async (req, res) => ok(
  res, await service.cancelSubsidyTicket(req.params.ma), 'Đã hủy phiếu trợ giá'
);
const devSimulate = async (req, res) => ok(
  res, await sepay.simulateSubsidyTicket(req.params.ma), 'Đã giả lập SePay xác nhận chuyển trợ giá'
);

module.exports = { overview, create, cancel, devSimulate };
