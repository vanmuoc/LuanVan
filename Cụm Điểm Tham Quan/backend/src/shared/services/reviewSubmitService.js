const reviewModel = require('../../models/kdl/productReviewModel');
const readiness = require('../../services/kdl/kdlReadinessConditions');
const notification = require('./notificationService');
const { withTransaction } = require('../utils/tx');
const { AppError } = require('../errors/AppError');
const { ERROR_CODES } = require('../errors/codes');

const SUBMITTABLE = new Set(['CHUA_GUI_DUYET', 'DA_TU_CHOI']);
const KINDS = Object.freeze({
  dv: { latest: 'latestDvStatus', ready: 'readyDv', insert: 'insertDvStatus', label: 'dịch vụ', name: 'dvkdl_ten', ma: 'dvkdl_ma' },
  dtq: { latest: 'latestDtqStatus', ready: 'readyDtq', insert: 'insertDtqStatus', label: 'điểm tham quan', name: 'dtq_ten', ma: 'dtq_ma' },
});

function fail(status, code, message) {
  return new AppError(code, status, message);
}

// Dùng chung bộ điều kiện với endpoint preflight để câu lỗi & cổng chặn không bao giờ lệch.
async function assertKdlConfig(kdlMa) {
  const failed = (await readiness.kdlConfigConditions(kdlMa)).find((c) => !c.dat);
  if (failed) throw fail(422, ERROR_CODES.VALIDATION_ERROR, failed.thong_diep_gui_duyet);
}

async function assertNganhFee(ndvMa) {
  const cond = await readiness.nganhFeeCondition(ndvMa);
  if (!cond.dat) throw fail(422, ERROR_CODES.VALIDATION_ERROR, cond.thong_diep_gui_duyet);
}

async function assertReady(kind, ma) {
  const ready = await reviewModel[KINDS[kind].ready](ma);
  const failed = readiness.productConditions(kind, ready).find((c) => !c.dat);
  if (failed) throw fail(422, ERROR_CODES.VALIDATION_ERROR, failed.thong_diep_gui_duyet);
}

async function submit(kind, kdlMa, product) {
  const cfg = KINDS[kind];
  const ma = product[cfg.ma];
  const latest = await reviewModel[cfg.latest](ma);
  const currentStatus = latest?.ttduyet_ma || 'CHUA_GUI_DUYET';
  if (!SUBMITTABLE.has(currentStatus)) {
    throw fail(409, ERROR_CODES.CONFLICT,
      `${cfg.label} đang ở trạng thái không thể gửi duyệt (chờ duyệt, đã duyệt hoặc bị đình chỉ)`);
  }
  await assertKdlConfig(kdlMa);
  await assertNganhFee(product.ndv_ma);
  await assertReady(kind, ma);

  await withTransaction(async (client) => {
    await reviewModel[cfg.insert](ma, 'CHUA_DUYET', `KDL gửi duyệt ${cfg.label}`, client);
    await notification.notifySan({
      ten: `Yêu cầu duyệt ${cfg.label} mới`,
      noidung: `Khu du lịch vừa gửi duyệt ${cfg.label} "${product[cfg.name]}". Vui lòng kiểm tra và phản hồi.`,
    }, client);
  });
  return { submitted: true, ttduyet_ma: 'CHUA_DUYET', message: 'Đã gửi yêu cầu duyệt tới Sàn' };
}

module.exports = { submit };
