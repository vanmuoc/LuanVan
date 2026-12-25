const reviewModel = require('../../models/kdl/productReviewModel');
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

async function assertKdlConfig(kdlMa) {
  if (!(await reviewModel.countKdlSepayDefault(kdlMa))) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR,
      'Khu du lịch chưa cấu hình tài khoản nhận tiền SePay mặc định có Webhook Secret');
  }
  if (!(await reviewModel.countKdlCancelPolicy(kdlMa))) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR,
      'Khu du lịch chưa cấu hình chính sách phí hủy đơn');
  }
}

async function assertNganhFee(ndvMa) {
  if (!(await reviewModel.countNganhFee(ndvMa))) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR,
      'Ngành dịch vụ này chưa được Sàn cấu hình % phí chiết khấu');
  }
}

async function assertReady(kind, ma) {
  const cfg = KINDS[kind];
  const ready = await reviewModel[cfg.ready](ma);
  if (!ready || !ready.so_anh) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR, `Vui lòng thêm ít nhất 1 ảnh cho ${cfg.label} trước khi gửi duyệt`);
  }
  if (!ready.so_khung_gio) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR, `Vui lòng chọn ít nhất 1 khung giờ đang bật cho ${cfg.label}`);
  }
  if (!ready.so_gia) {
    throw fail(422, ERROR_CODES.VALIDATION_ERROR, `Vui lòng thêm ít nhất 1 mức giá cho ${cfg.label}`);
  }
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
