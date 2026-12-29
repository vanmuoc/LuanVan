const service = require('../../services/kh/khVoucherWalletService');
const { ok } = require('../../shared/http/respond');

async function listPublic(req, res) {
  const khMa = req.auth?.role === 'KH' ? req.auth.kh_ma : null;
  if (req.query?.loai || req.query?.page || req.query?.pageSize) {
    return ok(res, await service.listPublicPage(khMa, req.query));
  }
  const kdlSlug = req.query?.kdl_slug ? String(req.query.kdl_slug).trim() : '';
  const data = kdlSlug ? await service.listPublic(khMa, kdlSlug) : await service.listPublic(khMa);
  return ok(res, data);
}

async function listWallet(req, res) {
  return ok(res, await service.listWallet(req.auth.kh_ma, req.query));
}

async function save(req, res) {
  return ok(res, await service.save(req.auth.kh_ma, req.body.loai, req.body.voucher_token), 'Đã lưu mã giảm giá');
}

async function unsave(req, res) {
  return ok(res, await service.unsave(req.auth.kh_ma, req.body.loai, req.body.voucher_token), 'Đã bỏ lưu mã giảm giá');
}

module.exports = { listPublic, listWallet, save, unsave };
