const model = require('../../models/common/reviewModel');
const read = require('../../models/common/reviewReadModel');
const rating = require('../../models/common/ratingSyncModel');
const notification = require('../../shared/services/notificationService');
const { withTransaction } = require('../../shared/utils/tx');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { decodeEntitySlug, encodeEntitySlug } = require('../../shared/utils/slugToken');
const { AppError } = require('../../shared/errors/AppError');
const { ERROR_CODES } = require('../../shared/errors/codes');

const invalid = (message) => new AppError(ERROR_CODES.VALIDATION_ERROR, 422, message);
const notFound = (message) => new AppError(ERROR_CODES.NOT_FOUND, 404, message);
const duplicate = (message) => new AppError(ERROR_CODES.DUPLICATE_RESOURCE, 409, message);

const clip = (v, max) => String(v || '').trim().slice(0, max);

/** Che tên khách hàng khi hiển thị công khai / cho KDL. */
function maskName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Khách hàng';
  if (parts.length === 1) return `${parts[0].slice(0, 1)}***`;
  if (parts.length === 2) return `${parts[0].slice(0, 1)}*** ${parts[1]}`;
  return `${parts[0]} *** ${parts[parts.length - 1]}`;
}

const reviewToken = (loai, hdMa, doiTuongMa) => encodeEntitySlug('danh-gia', `${loai}|${hdMa}|${doiTuongMa}`);

const REVIEW_LOAI = new Set(['dich-vu', 'diem-tham-quan', 'phuc-vu']);
const SAO_VALUES = new Set(['1', '2', '3', '4', '5']);

function normalizeFilters(query = {}) {
  return {
    loai: REVIEW_LOAI.has(query.loai) ? query.loai : null,
    sao: SAO_VALUES.has(String(query.sao || '')) ? Number(query.sao) : null,
    trang_thai: ['da', 'chua'].includes(query.trang_thai) ? query.trang_thai : null,
  };
}

/** [KH-16] Điều kiện đánh giá: hóa đơn của KH + phần đơn KDL HOAN_THANH + mục đã check-in. */
async function getEligibility(khMa, query = {}) {
  const hdMa = decodeEntitySlug(query.hd_token);
  const kdlMa = decodeEntitySlug(query.kdl_slug);
  const order = await model.findOwnedOrder(hdMa, khMa);
  if (!order) throw notFound('Hóa đơn không tồn tại hoặc không thuộc tài khoản của bạn');
  const sub = await model.findSubStatus(hdMa, kdlMa);
  if (!sub) throw notFound('Phần đơn của Khu du lịch không tồn tại trong hóa đơn');
  const kdl = await model.findKdlBrief(kdlMa);
  const done = sub.ttd_ma === 'HOAN_THANH';
  const dvRows = done ? await model.listEligibleDv(order.lt_ma, kdlMa) : [];
  const dtqRows = done ? await model.listEligibleDtq(order.lt_ma, kdlMa) : [];
  const doneDv = done ? await model.reviewedDv(hdMa) : [];
  const doneDtq = done ? await model.reviewedDtq(hdMa) : [];
  const donePv = done ? await model.hasServiceReview(hdMa, kdlMa) : false;
  return {
    da_hoan_thanh: done,
    kdl: { slug: encodeEntitySlug(kdl?.kdl_ten || 'khu-du-lich', kdlMa), ten: kdl?.kdl_ten || 'Khu du lịch' },
    phuc_vu: { da_danh_gia: donePv },
    muc: [
      ...dvRows.map((r) => ({
        loai: 'dich-vu', slug: encodeEntitySlug(r.dvkdl_ten, r.dvkdl_ma), ten: r.dvkdl_ten,
        da_danh_gia: doneDv.includes(r.dvkdl_ma),
      })),
      ...dtqRows.map((r) => ({
        loai: 'diem-tham-quan', slug: encodeEntitySlug(r.dtq_ten, r.dtq_ma), ten: r.dtq_ten,
        da_danh_gia: doneDtq.includes(r.dtq_ma),
      })),
    ],
  };
}

function lowText(kdlTen, tenMuc, body) {
  const note = body.noidung ? ` Nội dung: ${clip(body.noidung, 400)}` : '';
  return clip(`Khách hàng vừa đánh giá ${body.sao} sao cho "${tenMuc}" tại ${kdlTen}.${note}`, 2000);
}

async function createReview(khMa, body) {
  const hdMa = decodeEntitySlug(body.hd_token);
  const kdlMa = decodeEntitySlug(body.kdl_slug);
  const itemMa = body.loai === 'khu-du-lich' ? kdlMa : decodeEntitySlug(body.slug);
  const order = await model.findOwnedOrder(hdMa, khMa);
  if (!order) throw notFound('Hóa đơn không tồn tại hoặc không thuộc tài khoản của bạn');
  const sub = await model.findSubStatus(hdMa, kdlMa);
  if (!sub || sub.ttd_ma !== 'HOAN_THANH') throw invalid('Chỉ được đánh giá phần đơn đã hoàn thành');
  const kdl = await model.findKdlBrief(kdlMa);
  if (!kdl) throw notFound('Khu du lịch không tồn tại');

  let tenMuc = kdl.kdl_ten;
  if (body.loai !== 'khu-du-lich') {
    const list = body.loai === 'dich-vu'
      ? await model.listEligibleDv(order.lt_ma, kdlMa)
      : await model.listEligibleDtq(order.lt_ma, kdlMa);
    const key = body.loai === 'dich-vu' ? 'dvkdl_ma' : 'dtq_ma';
    const item = list.find((r) => r[key] === itemMa);
    if (!item) throw invalid('Mục này chưa được check-in trong đơn nên chưa thể đánh giá');
    tenMuc = body.loai === 'dich-vu' ? item.dvkdl_ten : item.dtq_ten;
  }

  const data = {
    sao: body.sao, noidung: body.noidung, hinhanh: body.hinhanh, video: body.video,
    hd_kdl_ma: hdMa, kdl_ma: kdlMa, dvkdl_ma: itemMa, dtq_ma: itemMa,
  };
  try {
    await withTransaction(async (client) => {
      if (body.loai === 'khu-du-lich') {
        if (await model.hasServiceReview(hdMa, kdlMa, client)) throw duplicate('Bạn đã đánh giá chất lượng phục vụ Khu du lịch này');
        await model.insertServiceReview(data, client);
      } else if (body.loai === 'dich-vu') {
        if ((await model.reviewedDv(hdMa, client)).includes(itemMa)) throw duplicate('Bạn đã đánh giá dịch vụ này');
        await model.insertDvReview(data, client);
      } else {
        if ((await model.reviewedDtq(hdMa, client)).includes(itemMa)) throw duplicate('Bạn đã đánh giá điểm tham quan này');
        await model.insertDtqReview(data, client);
      }
      await rating.syncKdlRating(kdlMa, client);
      if (body.loai === 'dich-vu') await rating.syncDvCategoryRating(itemMa, client);
      if (body.loai === 'diem-tham-quan') await rating.syncDtqCategoryRating(itemMa, client);
      if (body.sao <= 2) {
        await notification.notifyKdl({ kdl_ma: kdlMa, ten: 'Cảnh báo đánh giá thấp', noidung: lowText(kdl.kdl_ten, tenMuc, body) }, client);
        const low = body.loai === 'khu-du-lich'
          ? await rating.countKdlLow(kdlMa, client)
          : body.loai === 'dich-vu'
            ? await rating.countDvLow(itemMa, client)
            : await rating.countDtqLow(itemMa, client);
        if (low >= 3) {
          await notification.notifySan({
            ten: 'Cảnh báo chất lượng',
            noidung: clip(`"${tenMuc}" của ${kdl.kdl_ten} đã nhận ${low} đánh giá không quá 2 sao. Đề nghị Sàn kiểm tra chất lượng.`, 2000),
          }, client);
        }
      }
    });
  } catch (error) {
    if (error?.code === '23505') throw duplicate('Bạn đã đánh giá mục này trong hóa đơn');
    throw error;
  }
  return { loai: body.loai, sao: body.sao };
}

async function listKdlReviews(kdlMa, query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const filters = normalizeFilters(query);
  const rawItems = await read.listKdlReviews(kdlMa, filters, limit, offset);
  const total = await read.countKdlReviews(kdlMa, filters);
  const items = rawItems.map((r) => ({
    token: reviewToken(r.loai, r.hd_kdl_ma, r.doi_tuong_ma),
    loai: r.loai,
    doi_tuong: { slug: encodeEntitySlug(r.doi_tuong_ten, r.doi_tuong_ma), ten: r.doi_tuong_ten },
    sao: r.sao,
    noidung: r.noidung,
    hinhanh: r.hinhanh,
    video: r.video,
    thoidiem: r.thoidiem,
    ten_khach: maskName(r.kh_ten),
    phan_hoi: r.noidungphanhoi ? { noidung: r.noidungphanhoi, thoidiem: r.thoidiemphanhoi } : null,
  }));
  return { items, meta: buildMeta(page, pageSize, total) };
}

/** [KDL-15] Chỉ cập nhật nội dung + thời điểm phản hồi; không đụng sao/nội dung của khách. */
async function replyReview(kdlMa, token, body) {
  const [loai, hdMa, doiTuongMa] = String(decodeEntitySlug(token) || '').split('|');
  if (loai === 'phuc-vu') {
    if (!(await model.hasServiceReview(hdMa, kdlMa))) throw notFound('Không tìm thấy đánh giá cần phản hồi');
    await model.replyServiceReview(hdMa, kdlMa, body.noidungphanhoi);
  } else if (loai === 'dich-vu') {
    if (!(await model.findDvReview(hdMa, doiTuongMa, kdlMa))) throw notFound('Không tìm thấy đánh giá cần phản hồi');
    await model.replyDvReview(hdMa, doiTuongMa, body.noidungphanhoi);
  } else if (loai === 'diem-tham-quan') {
    if (!(await model.findDtqReview(hdMa, doiTuongMa, kdlMa))) throw notFound('Không tìm thấy đánh giá cần phản hồi');
    await model.replyDtqReview(hdMa, doiTuongMa, body.noidungphanhoi);
  } else {
    throw notFound('Đánh giá không tồn tại');
  }
  return { da_phan_hoi: true };
}

module.exports = { getEligibility, createReview, listKdlReviews, replyReview, maskName };
