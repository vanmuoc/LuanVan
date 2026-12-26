const service = require('../../services/kdl/kdlOrderCheckinService');
const { ok } = require('../../shared/http/respond');

async function list(req, res) {
  return ok(res, await service.listOrders(req.auth.kdl_ma, req.query));
}

async function detail(req, res) {
  return ok(res, await service.detail(req.auth.kdl_ma, req.params.hdToken));
}

async function scan(req, res) {
  return ok(res, await service.scan(req.auth.kdl_ma, req.params.veMa));
}

async function checkin(req, res) {
  return ok(res, await service.checkin(req.auth.kdl_ma, req.body), 'Đã check-in vé điện tử');
}

async function undo(req, res) {
  return ok(res, await service.undo(req.auth.kdl_ma, req.body), 'Đã hoàn tác check-in');
}

async function complete(req, res) {
  return ok(res, await service.complete(req.auth.kdl_ma, req.body), 'Đã chốt hoàn tất phần đơn');
}

module.exports = { list, detail, scan, checkin, undo, complete };
