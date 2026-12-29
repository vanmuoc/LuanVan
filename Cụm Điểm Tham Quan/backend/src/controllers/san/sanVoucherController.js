const service = require('../../services/san/sanVoucherService');
const { ok, created } = require('../../shared/http/respond');

async function list(req, res) {
  if (req.query?.page || req.query?.pageSize) {
    return ok(res, await service.listVouchersPage(req.auth.stmdtdl_ma, req.query));
  }
  return ok(res, await service.listVouchers(req.auth.stmdtdl_ma));
}

async function create(req, res) {
  return created(res, await service.createVoucher(req.auth.stmdtdl_ma, req.body), 'Đã tạo mã giảm giá');
}

async function update(req, res) {
  return ok(res, await service.updateVoucher(req.auth.stmdtdl_ma, req.params.ma, req.body), 'Đã cập nhật mã giảm giá');
}

async function remove(req, res) {
  return ok(res, await service.deleteVoucher(req.auth.stmdtdl_ma, req.params.ma), 'Đã xóa mã giảm giá');
}

module.exports = { list, create, update, remove };
