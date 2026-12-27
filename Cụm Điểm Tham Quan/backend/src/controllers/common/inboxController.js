const service = require('../../services/common/inboxBroadcastService');
const { ok, okPage } = require('../../shared/http/respond');

const AUTH_KEY = { kh: 'kh_ma', kdl: 'kdl_ma', san: 'stmdtdl_ma' };
const owner = (req, role) => req.auth[AUTH_KEY[role]];

const list = (role) => async (req, res) => {
  const { items, meta } = await service.listInbox(role, owner(req, role), req.query);
  return okPage(res, items, meta);
};
const unread = (role) => async (req, res) => ok(res, await service.unreadCount(role, owner(req, role)));
const mark = (role) => async (req, res) => ok(
  res, await service.markRead(role, owner(req, role), req.params.token), 'Đã đánh dấu đã đọc'
);
const markAll = (role) => async (req, res) => ok(
  res, await service.markAllRead(role, owner(req, role)), 'Đã đánh dấu tất cả đã đọc'
);

const media = (req) => ({
  files: (req.files?.files || []).map((f) => f._publicUrl).filter(Boolean),
  images: (req.files?.images || []).map((f) => f._publicUrl).filter(Boolean),
});

const kdlAudience = async (req, res) => ok(res, await service.kdlAudience(req.auth.kdl_ma, req.query.nhom));
const kdlBroadcast = async (req, res) => {
  const { files, images } = media(req);
  return ok(res, await service.kdlBroadcast(req.auth.kdl_ma, req.body, files, images), 'Đã gửi thông báo tới khách hàng');
};
const sanRecipients = async (req, res) => ok(res, await service.sanRecipients(req.query));
const sanBroadcast = async (req, res) => {
  const { files, images } = media(req);
  return ok(res, await service.sanBroadcast(req.body, files, images), 'Đã gửi thông báo');
};

module.exports = {
  listKh: list('kh'), listKdl: list('kdl'), listSan: list('san'),
  unreadKh: unread('kh'), unreadKdl: unread('kdl'), unreadSan: unread('san'),
  markKh: mark('kh'), markKdl: mark('kdl'), markSan: mark('san'),
  markAllKh: markAll('kh'), markAllKdl: markAll('kdl'), markAllSan: markAll('san'),
  kdlAudience, kdlBroadcast, sanRecipients, sanBroadcast,
};
