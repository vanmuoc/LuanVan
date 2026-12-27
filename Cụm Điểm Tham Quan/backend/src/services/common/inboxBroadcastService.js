const model = require('../../models/common/inboxModel');
const notification = require('../../shared/services/notificationService');
const { withTransaction } = require('../../shared/utils/tx');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { decodeEntitySlug, encodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const invalid = (m) => new AppError(ERROR_CODES.VALIDATION_ERROR, 422, m);
const notFound = (m) => new AppError(ERROR_CODES.NOT_FOUND, 404, m);

// Tra cứu động để giữ đúng hàm model hiện hành (dễ mock/không cache tham chiếu cũ).
function setOf(role) {
  const sets = {
    kh: { list: model.listKh, count: model.countKh, unread: model.unreadKh, mark: model.markKhRead, markAll: model.markKhAll },
    kdl: { list: model.listKdl, count: model.countKdl, unread: model.unreadKdl, mark: model.markKdlRead, markAll: model.markKdlAll },
    san: { list: model.listSan, count: model.countSan, unread: model.unreadSan, mark: model.markSanRead, markAll: model.markSanAll },
  };
  const set = sets[role];
  if (!set) throw notFound('Vai trò không hợp lệ');
  return set;
}

function maskName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Khách hàng';
  if (parts.length === 1) return `${parts[0].slice(0, 1)}***`;
  return `${parts[0]} *** ${parts[parts.length - 1]}`;
}

const mapItem = (row) => ({
  token: encodeEntitySlug(row.ten, row.ma),
  ten: row.ten,
  noidung: row.noidung,
  thoidiem: row.thoidiem,
  da_xem: row.da_xem,
  thoidiem_xem: row.thoidiem_xem,
  files: Array.isArray(row.files) ? row.files : [],
  images: Array.isArray(row.images) ? row.images : [],
});

/** [KH-17] / [KDL-16] / [SAN-12] chỉ đọc hộp thư của chính mình. */
async function listInbox(role, ownerMa, query = {}) {
  const set = setOf(role);
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const unread = query.trang_thai === 'chua';
  const items = await set.list(ownerMa, unread, limit, offset);
  const total = await set.count(ownerMa, unread);
  return { items: items.map(mapItem), meta: buildMeta(page, pageSize, total) };
}

const unreadCount = async (role, ownerMa) => ({ so_chua_doc: await setOf(role).unread(ownerMa) });

async function markRead(role, ownerMa, token) {
  const ma = decodeEntitySlug(token);
  if (!(await setOf(role).mark(ownerMa, ma))) {
    throw notFound('Thông báo không tồn tại hoặc không thuộc tài khoản của bạn');
  }
  return { da_xem: true };
}

const markAllRead = async (role, ownerMa) => ({ so_dong: await setOf(role).markAll(ownerMa) });

const daysOf = (nhom) => (nhom === '30' ? 30 : nhom === '90' ? 90 : null);

/** [KDL-17] Chỉ khách trong kh_theodoi_kdl của KDL mình, có bộ lọc từng đặt đơn 30/90 ngày. */
async function kdlAudience(kdlMa, nhom) {
  const followers = await model.listFollowers(kdlMa, daysOf(nhom));
  return { so_luong: followers.length, items: followers.map((f) => ({ ten: maskName(f.kh_ten) })) };
}

async function kdlBroadcast(kdlMa, body, files = [], images = []) {
  const followers = await model.listFollowers(kdlMa, daysOf(body.nhom));
  if (followers.length === 0) throw invalid('Chưa có khách hàng nào trong nhóm nhận thông báo');
  await withTransaction(async (client) => {
    for (const f of followers) {
      await notification.notifyKh({ kh_ma: f.kh_ma, ten: body.tieu_de, noidung: body.noidung, files, images }, client);
    }
  });
  return { so_nguoi_nhan: followers.length };
}

/** [SAN-13] Danh sách người nhận cho Admin chọn (1 KDL / 1 KH). */
async function sanRecipients(query = {}) {
  const doiTuong = query.doi_tuong === 'kh' ? 'kh' : 'kdl';
  const list = doiTuong === 'kdl'
    ? await model.listKdlRecipients(query.q || null)
    : await model.listKhRecipients(query.q || null);
  return { doi_tuong: doiTuong, items: list.map((r) => ({ slug: encodeEntitySlug(r.ten, r.ma), ten: r.ten })) };
}

async function resolveOneTarget(body) {
  const ma = decodeEntitySlug(body.nguoi_nhan);
  const found = body.doi_tuong === 'kdl' ? await model.findKdlByMa(ma) : await model.findKhByMa(ma);
  if (!found) throw notFound('Người nhận không tồn tại');
  return [{ ma }];
}

async function sanBroadcast(body, files = [], images = []) {
  const targets = body.pham_vi === 'tat_ca'
    ? (body.doi_tuong === 'kdl' ? await model.listKdlRecipients(null) : await model.listKhRecipients(null))
    : await resolveOneTarget(body);
  if (targets.length === 0) throw invalid('Không có người nhận hợp lệ');
  await withTransaction(async (client) => {
    for (const t of targets) {
      const payload = { ten: body.tieu_de, noidung: body.noidung, files, images };
      if (body.doi_tuong === 'kdl') await notification.notifyKdl({ kdl_ma: t.ma, ...payload }, client);
      else await notification.notifyKh({ kh_ma: t.ma, ...payload }, client);
    }
  });
  return { so_nguoi_nhan: targets.length };
}

module.exports = {
  listInbox, unreadCount, markRead, markAllRead,
  kdlAudience, kdlBroadcast, sanRecipients, sanBroadcast,
};
