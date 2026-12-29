const previewService = require('../../services/kh/khPreviewService');
const checkoutService = require('../../services/kh/khCheckoutService');
const queryService = require('../../services/kh/khOrderQueryService');
const ticketPassService = require('../../services/kh/khTicketPassService');
const sepayService = require('../../services/common/sepayWebhookService');
const cancelService = require('../../services/kh/khCancelOrderService');
const holdCancelService = require('../../services/kh/khHoldCancelService');
const { ok, created } = require('../../shared/http/respond');

async function preview(req, res) {
  return ok(res, await previewService.preview(req.auth.kh_ma, req.body));
}

async function checkout(req, res) {
  const data = await checkoutService.checkout(req.auth.kh_ma, req.body);
  return created(res, data, 'Đã tạo đơn hàng');
}

async function list(req, res) {
  return ok(res, await queryService.list(req.auth.kh_ma, req.query));
}

async function detail(req, res) {
  return ok(res, await queryService.detail(req.auth.kh_ma, req.params.hdToken));
}

async function devSimulateSePay(req, res) {
  return ok(res, await sepayService.simulateForOrder(req.auth.kh_ma, req.body));
}

async function myTickets(req, res) {
  if (req.query?.page || req.query?.pageSize || req.query?.nhom) {
    return ok(res, await ticketPassService.listMyTicketsPage(req.auth.kh_ma, req.query));
  }
  return ok(res, await ticketPassService.listMyTickets(req.auth.kh_ma));
}

async function previewCancel(req, res) {
  return ok(res, await cancelService.preview(req.auth.kh_ma, req.params.hdToken));
}

async function cancel(req, res) {
  return ok(res, await cancelService.cancelOrderByCustomer(req.auth.kh_ma, req.params.hdToken, req.body));
}

async function cancelHold(req, res) {
  return ok(res, await holdCancelService.cancelHeldOrder(req.auth.kh_ma, req.params.hdToken));
}

module.exports = {
  preview, checkout, list, detail, devSimulateSePay, myTickets, previewCancel, cancel, cancelHold,
};
