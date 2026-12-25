const model = require('../../models/kh/khSocialModel');
const { decodeEntitySlug, encodeEntitySlug } = require('../../shared/utils/slugToken');
const { withTransaction } = require('../../shared/utils/tx');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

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

async function getInteractions(khMa) {
  const [dichVu, diemThamQuan, khuDuLich] = await Promise.all([
    model.listLikedDichVu(khMa),
    model.listLikedDiemThamQuan(khMa),
    model.listFollowedKhuDuLich(khMa),
  ]);
  return {
    dich_vu: dichVu.map(decorateDichVu),
    diem_tham_quan: diemThamQuan.map(decorateDiemThamQuan),
    khu_du_lich: khuDuLich.map(decorateKhuDuLich),
  };
}

module.exports = { getInteractions, getStatus, setInteraction };
