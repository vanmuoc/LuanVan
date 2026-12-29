const model = require('../../models/san/sanModerationModel');
const notification = require('../../shared/services/notificationService');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { withTransaction } = require('../../shared/utils/tx');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const DECISIONS = Object.freeze({
  DA_DUYET: 'Đã duyệt',
  DA_TU_CHOI: 'Từ chối',
  DINH_CHI: 'Đình chỉ',
});
const VALID = new Set(Object.keys(DECISIONS));
const ALLOWED_FROM = Object.freeze({
  DA_DUYET: new Set(['CHUA_DUYET', 'DINH_CHI']),
  DA_TU_CHOI: new Set(['CHUA_DUYET']),
  DINH_CHI: new Set(['DA_DUYET']),
});
const KINDS = Object.freeze({
  'dich-vu': {
    list: 'listDichVu', listPage: 'listDichVuPage', countByStatus: 'countDichVuByStatus',
    find: 'findDichVu', insert: 'insertDichVuStatus', label: 'dịch vụ', name: 'dvkdl_ten', ma: 'dvkdl_ma', slug: 'dvkdl_slug',
  },
  'diem-tham-quan': {
    list: 'listDiemThamQuan', listPage: 'listDiemThamQuanPage', countByStatus: 'countDiemThamQuanByStatus',
    find: 'findDiemThamQuan', insert: 'insertDiemThamQuanStatus', label: 'điểm tham quan', name: 'dtq_ten', ma: 'dtq_ma', slug: 'dtq_slug',
  },
});

function fail(status, code, message) {
  return new AppError(code, status, message);
}

function enrich(row, cfg) {
  if (!row) return row;
  return {
    ...row,
    kdl_slug: encodeEntitySlug(row.kdl_ten, row.kdl_ma),
    [cfg.slug]: encodeEntitySlug(row[cfg.name], row[cfg.ma]),
  };
}

async function list(kind) {
  const cfg = KINDS[kind];
  return (await model[cfg.list]()).map((row) => enrich(row, cfg));
}

async function listPage(kind, query = {}) {
  const cfg = KINDS[kind];
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const rawSt = query.trang_thai ? String(query.trang_thai).trim() : '';
  const trangThai = rawSt && rawSt !== 'ALL' ? rawSt : null;
  const [rows, groups] = await Promise.all([
    model[cfg.listPage](trangThai, limit, offset),
    model[cfg.countByStatus](),
  ]);
  const counts = { ALL: 0 };
  for (const r of groups) {
    const n = Number(r.total) || 0;
    counts[r.ttduyet_ma] = n;
    counts.ALL += n;
  }
  const total = trangThai ? (counts[trangThai] || 0) : counts.ALL;
  return {
    items: rows.map((row) => enrich(row, cfg)),
    meta: buildMeta(page, pageSize, total),
    counts,
  };
}

function assertDecision(payload) {
  if (!VALID.has(payload.ttduyet_ma)) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR, 'Trạng thái duyệt không hợp lệ');
  }
  if (payload.ttduyet_ma !== 'DA_DUYET' && String(payload.noidung || '').trim().length < 5) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR, 'Vui lòng nhập lý do ít nhất 5 ký tự khi từ chối hoặc đình chỉ');
  }
}

function assertTransition(currentStatus, nextStatus, label) {
  if (!currentStatus) return;
  const allowed = ALLOWED_FROM[nextStatus];
  if (!allowed || !allowed.has(currentStatus)) {
    throw fail(409, ERROR_CODES.CONFLICT, `Không thể chuyển trạng thái ${label} hiện tại sang ${DECISIONS[nextStatus]}`);
  }
}

async function moderate(kind, ma, payload) {
  const cfg = KINDS[kind];
  assertDecision(payload);
  const item = await model[cfg.find](ma);
  if (!item) throw fail(404, ERROR_CODES.NOT_FOUND, `Không tìm thấy ${cfg.label}`);
  assertTransition(item.ttduyet_ma, payload.ttduyet_ma, cfg.label);

  const noidung = String(payload.noidung || '').trim() || 'Sàn đã duyệt sản phẩm';
  await withTransaction(async (client) => {
    await model[cfg.insert](ma, payload.ttduyet_ma, noidung, client);
    const action =
      payload.ttduyet_ma === 'DA_DUYET'
        ? 'đã được Sàn duyệt'
        : payload.ttduyet_ma === 'DA_TU_CHOI'
          ? 'đã bị Sàn từ chối'
          : 'đã bị Sàn đình chỉ';
    const reasonText = payload.ttduyet_ma === 'DA_DUYET' ? '' : ` Lý do: ${noidung}`;
    await notification.notifyKdl({
      kdl_ma: item.kdl_ma,
      ten: `Kết quả duyệt ${cfg.label}`,
      noidung: `${cfg.label.charAt(0).toUpperCase() + cfg.label.slice(1)} "${item[cfg.name]}" ${action}.${reasonText}`,
    }, client);
  });
  return {
    ttduyet_ma: payload.ttduyet_ma,
    ttduyet_ten: DECISIONS[payload.ttduyet_ma],
    message: `${DECISIONS[payload.ttduyet_ma]} ${cfg.label} thành công`,
  };
}

module.exports = { list, listPage, moderate };
