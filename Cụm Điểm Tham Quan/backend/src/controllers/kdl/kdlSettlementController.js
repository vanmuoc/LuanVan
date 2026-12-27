const service = require('../../services/common/settlementService');
const sepay = require('../../services/common/sepayWebhookService');
const { ok, created } = require('../../shared/http/respond');

const overview = async (req, res) => ok(res, await service.getKdlSettlement(req.auth.kdl_ma, req.query));
const create = async (req, res) => created(
  res, await service.createFeeTicket(req.auth.kdl_ma, req.body), 'Đã tạo phiếu tất toán phí sàn'
);
const cancel = async (req, res) => ok(
  res, await service.cancelFeeTicket(req.auth.kdl_ma, req.params.ma), 'Đã hủy phiếu tất toán phí sàn'
);
const devSimulate = async (req, res) => ok(
  res, await sepay.simulateFeeTicket(req.params.ma), 'Đã giả lập SePay xác nhận thanh toán'
);

module.exports = { overview, create, cancel, devSimulate };
