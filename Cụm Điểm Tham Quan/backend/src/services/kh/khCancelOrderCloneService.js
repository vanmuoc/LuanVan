const writeModel = require('../../models/kh/khCancelOrderWriteModel');
const ltModel = require('../../models/kh/lichTrinhModel');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { MAX_OPEN } = require('./lichTrinhService');

/**
 * Nhân bản lịch trình gốc (giữ lt_dadat = TRUE) thành 1 lịch trình nháp mới để khách sửa & đặt lại.
 * Chỉ tạo khi khách còn < 10 lịch trình mở; trả về null nếu đã đạt trần.
 */
async function cloneAfterCancel(order, lt, client) {
  await ltModel.lockCustomer(order.kh_ma, client);
  if (await ltModel.countOpen(order.kh_ma, client) >= MAX_OPEN) return null;
  const ltMa = await nextCode('LT', 'lichtrinh', 'lt_ma', 6, client);
  const ten = `Đặt lại - ${lt?.lt_ten || 'Lịch trình'}`.slice(0, 100);
  await writeModel.insertCloneItinerary({
    lt_ma: ltMa,
    lt_ten: ten,
    lt_mota: lt?.lt_mota ?? null,
    lt_ngaybatdau: lt?.lt_ngaybatdau ?? null,
    lt_ngayketthuc: lt?.lt_ngayketthuc ?? null,
    lt_ma_goc: order.lt_ma,
    kh_ma: order.kh_ma,
  }, client);
  await ltModel.refreshDates(ltMa, client);
  return { lt_token: encodeEntitySlug(ten, ltMa), lt_ten: ten };
}

/**
 * NC-04: đơn giữ chỗ hết hạn vẫn phải trả lịch trình về giỏ, nhưng lịch trình gốc đã có
 * hóa đơn (UNIQUE + ON DELETE RESTRICT) nên không thể mở lại. Tạo bản sao cùng tên để khách
 * tiếp tục sửa/đặt lại và xóa được, còn lịch trình gốc giữ làm mỏ neo hóa đơn.
 */
async function cloneForExpiry(order, lt, client) {
  const ltMa = await nextCode('LT', 'lichtrinh', 'lt_ma', 6, client);
  const ten = String(lt?.lt_ten || 'Lịch trình').slice(0, 100);
  await writeModel.insertCloneItinerary({
    lt_ma: ltMa,
    lt_ten: ten,
    lt_mota: lt?.lt_mota ?? null,
    lt_ngaybatdau: lt?.lt_ngaybatdau ?? null,
    lt_ngayketthuc: lt?.lt_ngayketthuc ?? null,
    lt_ma_goc: order.lt_ma,
    kh_ma: order.kh_ma,
  }, client);
  await ltModel.refreshDates(ltMa, client);
  return { lt_token: encodeEntitySlug(ten, ltMa), lt_ten: ten };
}

module.exports = { cloneAfterCancel, cloneForExpiry };
