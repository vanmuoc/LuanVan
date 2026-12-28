const model = require('../../models/kh/khSocialModel');
const { decodeEntitySlug, encodeEntitySlug } = require('../../shared/utils/slugToken');
const { withTransaction } = require('../../shared/utils/tx');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const album = require('../common/publicAlbumService');

const TYPES = {
  'dich-vu': {
    label: 'dịch vụ',
    find: 'findDichVu',
    toggle: 'toggleDichVu',
    sync: 'syncDichVu',
    requiresApproval: true,
  },
  'diem-tham-quan': {
    label: 'điểm tham quan',
    find: 'findDiemThamQuan',
    toggle: 'toggleDiemThamQuan',
    sync: 'syncDiemThamQuan',
    requiresApproval: true,
  },
  'khu-du-lich': {
    label: 'khu du lịch',
    find: 'findKhuDuLich',
    toggle: 'toggleKhuDuLich',
    sync: 'syncKhuDuLich',
    requiresApproval: false,
  },
};

function normalizeType(raw) {
  const value = String(raw || '').trim();
  const type = value === 'kdl' ? 'khu-du-lich' : value;
  const conf = TYPES[type];
  if (!conf) {
    throw new AppError(ERROR_CODES.VALIDATION_ERROR, 422, 'Loại tương tác không hợp lệ');
  }
  return { type, conf };
}

function notFound(conf) {
  return new AppError(
    ERROR_CODES.NOT_FOUND,
    404,
    `Không tìm thấy ${conf.label}${conf.requiresApproval ? ' hoặc chưa được duyệt' : ''}`
  );
}

const kdlSlug = (row) => encodeEntitySlug(row.kdl_ten, row.kdl_ma);
const decorateDichVu = (row) => ({
  ...row,
  kdl_slug: kdlSlug(row),
  dvkdl_slug: encodeEntitySlug(row.dvkdl_ten, row.dvkdl_ma),
});
const decorateDiemThamQuan = (row) => ({
  ...row,
  kdl_slug: kdlSlug(row),
  dtq_slug: encodeEntitySlug(row.dtq_ten, row.dtq_ma),
});
const decorateKhuDuLich = (row) => ({ ...row, kdl_slug: kdlSlug(row) });

async function findVisible(conf, slug, khMa) {
  let ma;
  try {
    ma = decodeEntitySlug(slug);
  } catch (_) {
    throw notFound(conf);
  }
  const row = await model[conf.find](ma, khMa);
  if (!row || (conf.requiresApproval && row.ttduyet_ma !== 'DA_DUYET')) throw notFound(conf);
  return { ma, row };
}

async function setInteraction(rawType, slug, khMa, active) {
  const { conf } = normalizeType(rawType);
  const { ma } = await findVisible(conf, slug, khMa);
  const count = await withTransaction(async (client) => {
    await model[conf.toggle](ma, khMa, active, client);
    const updated = await model[conf.sync](ma, client);
    return Number(updated?.count ?? 0);
  });
  return { active: Boolean(active), count };
}

async function getStatus(rawType, slug, khMa) {
  const { conf } = normalizeType(rawType);
  const { row } = await findVisible(conf, slug, khMa);
  return { active: Boolean(row.active), count: Number(row.count ?? 0) };
}

// Mỗi tab Yêu thích/Đang theo dõi nạp riêng 1 nhóm để FE cuộn tới đâu tải tới đó.
const LIST_CONF = {
  'dich-vu': { list: 'listLikedDichVu', decorate: decorateDichVu, key: 'dich_vu' },
  'diem-tham-quan': { list: 'listLikedDiemThamQuan', decorate: decorateDiemThamQuan, key: 'diem_tham_quan' },
  'khu-du-lich': { list: 'listFollowedKhuDuLich', decorate: decorateKhuDuLich, key: 'khu_du_lich' },
};

async function getInteractions(khMa, query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const raw = String(query.loai || '').trim();
  const loai = LIST_CONF[raw] ? raw : 'dich-vu';
  const conf = LIST_CONF[loai];
  const [rows, soLuongDv, soLuongDtq, soLuongKdl] = await Promise.all([
    model[conf.list](khMa, limit, offset),
    model.countLikedDichVu(khMa),
    model.countLikedDiemThamQuan(khMa),
    model.countFollowedKhuDuLich(khMa),
  ]);
  const so_luong = { dich_vu: soLuongDv, diem_tham_quan: soLuongDtq, khu_du_lich: soLuongKdl };
  const decorated = rows.map(conf.decorate);
  const items = loai === 'dich-vu' ? await album.attachDichVu(decorated)
    : loai === 'diem-tham-quan' ? await album.attachDiemThamQuan(decorated)
      : decorated;
  return {
    loai,
    items,
    meta: buildMeta(page, pageSize, so_luong[conf.key]),
    so_luong,
  };
}

module.exports = { getInteractions, getStatus, setInteraction };
