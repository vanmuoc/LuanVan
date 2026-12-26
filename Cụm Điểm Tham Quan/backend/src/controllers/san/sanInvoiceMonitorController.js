const service = require('../../services/san/sanInvoiceMonitorService');
const { ok } = require('../../shared/http/respond');

async function list(req, res) {
  return ok(res, await service.listInvoices(req.query));
}

async function detail(req, res) {
  return ok(res, await service.invoiceDetail(req.params.hdToken));
}

async function sepay(req, res) {
  return ok(res, await service.listSepay(req.query));
}

async function options(_req, res) {
  return ok(res, await service.filterOptions());
}

module.exports = { list, detail, sepay, options };
