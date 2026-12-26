const readModel = require('../../models/kdl/kdlOrderReadModel');
const ticketModel = require('../../models/kdl/kdlTicketReadModel');
const refundModel = require('../../models/common/refundModel');
const { mapRefund } = require('../common/incidentRefundDto');
const checkinModel = require('../../models/kdl/kdlOrderCheckinModel');
const expiryModel = require('../../models/kdl/kdlOrderExpiryModel');
const statusService = require('./kdlSubOrderStatusService');
const { withTransaction } = require('../../shared/utils/tx');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { encodeEntitySlug } = require('../../shared/utils/slugToken');
const { ERROR_CODES } = require('../../shared/errors/codes');
const {
  fail, todayVN, dateOrNull, tokenOrNull, normalizeCodes, mapOrder, mapTicket,
} = require('./kdlCheckinShared');

const STATUSES = new Set(['CHO_THANH_TOAN', 'DA_THANH_TOAN', 'HOAN_THANH', 'DA_HUY']);

async function listOrders(kdlMa, query = {}) {
  await statusService.autoCompleteExpiredPaidSubOrders();
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const rawStatus = String(query.trangthai || '').trim();
  const params = [
    kdlMa, STATUSES.has(rawStatus) ? rawStatus : null,
    dateOrNull(query.tu_ngay, 'Từ ngày'), dateOrNull(query.den_ngay, 'Đến ngày'),
    String(query.q || '').trim() || null,
  ];
  const [rows, total] = await Promise.all([
    readModel.listOrders(params, limit, offset),
    readModel.countOrders(params),
  ]);
  return { items: rows.map(mapOrder), meta: buildMeta(page, pageSize, total) };
}

async function buildDetail(kdlMa, hdMa) {
  const order = await readModel.findOrder(kdlMa, hdMa);
  if (!order) fail(404, 'Không tìm thấy phần đơn của Khu du lịch', ERROR_CODES.NOT_FOUND);
  const [tickets, history, passed, refunds] = await Promise.all([
    ticketModel.listTickets(order.lt_ma, kdlMa),
    checkinModel.listSubStatuses(hdMa, kdlMa),
    expiryModel.hasPassedLastShift(hdMa, kdlMa),
    refundModel.listForSub(hdMa, kdlMa),
  ]);
  return {
    ...mapOrder(order),
    lich_su: history,
    ve: tickets.map(mapTicket),
    hoan_tien: refunds.map(mapRefund),
    co_the_chot: Boolean(passed?.qua_gio) && order.trangthai === 'DA_THANH_TOAN',
  };
}

const detail = async (kdlMa, hdToken) => buildDetail(kdlMa, tokenOrNull(hdToken, 'Đơn hàng'));

async function scan(kdlMa, veMa) {
  const code = String(veMa || '').trim().toUpperCase();
  if (!code) fail(422, 'Thiếu mã vé điện tử');
  const ticket = await ticketModel.findTicketByCode(code);
  if (!ticket) fail(404, 'Không tìm thấy vé điện tử', ERROR_CODES.NOT_FOUND);
  if (ticket.kdl_ma !== kdlMa) fail(403, 'Vé không thuộc Khu du lịch của bạn', ERROR_CODES.FORBIDDEN);
  return { hd_token: encodeEntitySlug(ticket.lt_ten, ticket.hd_kdl_ma), ma_ve: code };
}

async function loadPicked(client, sub, codes, kdlMa) {
  const tickets = await ticketModel.listTickets(sub.lt_ma, kdlMa, client);
  const byCode = new Map(tickets.map((row) => [row.ma_ve, row]));
  const picked = codes.map((code) => byCode.get(code));
  if (picked.some((row) => !row)) fail(422, 'Có mã vé không thuộc phần đơn của Khu du lịch');
  return picked;
}

async function updateTickets(client, picked, thoidiem, ghichu) {
  for (const loai of ['dich-vu', 'diem-tham-quan']) {
    const list = picked.filter((row) => row.loai === loai).map((row) => row.ma_ve);
    if (list.length) await checkinModel.updateCheckin(loai, list, thoidiem, ghichu, client);
  }
}

async function checkin(kdlMa, body = {}) {
  const hdMa = tokenOrNull(body.hd_token, 'Đơn hàng');
  const codes = normalizeCodes(body.ve_ma_list);
  const ghichu = String(body.ghichu || '').trim().slice(0, 500) || null;
  return withTransaction(async (client) => {
    const sub = await readModel.lockSubOrder(hdMa, kdlMa, client);
    if (!sub) fail(404, 'Không tìm thấy phần đơn của Khu du lịch', ERROR_CODES.NOT_FOUND);
    const latest = await checkinModel.findLatestSubStatus(hdMa, kdlMa, client);
    if (latest?.trang_thai !== 'DA_THANH_TOAN') fail(422, 'Chỉ check-in khi phần đơn đang Đã thanh toán');
    const picked = await loadPicked(client, sub, codes, kdlMa);
    const daDung = picked.filter((row) => row.checkin).map((row) => row.ma_ve);
    if (daDung.length) fail(422, `Vé đã check-in trước đó: ${daDung.join(', ')}`);
    const today = todayVN();
    const saiNgay = picked.filter((row) => row.ngay !== today).map((row) => row.ma_ve);
    if (saiNgay.length) fail(422, `Chỉ check-in vé dùng hôm nay (${today}). Vé sai ngày: ${saiNgay.join(', ')}`);
    await updateTickets(client, picked, new Date(), ghichu);
    const conLai = Number(await checkinModel.countUnchecked(hdMa, kdlMa, client));
    const hoanThanh = conLai === 0
      ? await statusService.finishSub(client, hdMa, kdlMa, 'Đã check-in đủ 100% vé') : false;
    return { da_checkin: picked.length, con_lai: conLai, hoan_thanh: hoanThanh };
  });
}

async function undo(kdlMa, body = {}) {
  const hdMa = tokenOrNull(body.hd_token, 'Đơn hàng');
  const codes = normalizeCodes(body.ve_ma_list);
  return withTransaction(async (client) => {
    const sub = await readModel.lockSubOrder(hdMa, kdlMa, client);
    if (!sub) fail(404, 'Không tìm thấy phần đơn của Khu du lịch', ERROR_CODES.NOT_FOUND);
    const latest = await checkinModel.findLatestSubStatus(hdMa, kdlMa, client);
    if (latest?.trang_thai !== 'DA_THANH_TOAN') {
      fail(422, 'Chỉ hoàn tác khi phần đơn còn Đã thanh toán (chưa Hoàn thành)');
    }
    const picked = await loadPicked(client, sub, codes, kdlMa);
    const chuaDung = picked.filter((row) => !row.checkin).map((row) => row.ma_ve);
    if (chuaDung.length) fail(422, `Vé chưa check-in nên không thể hoàn tác: ${chuaDung.join(', ')}`);
    await updateTickets(client, picked, null, null);
    const conLai = Number(await checkinModel.countUnchecked(hdMa, kdlMa, client));
    return { da_hoan_tac: picked.length, con_lai: conLai, hoan_thanh: false };
  });
}

async function complete(kdlMa, body = {}) {
  const hdMa = tokenOrNull(body.hd_token, 'Đơn hàng');
  return withTransaction(async (client) => {
    const sub = await readModel.lockSubOrder(hdMa, kdlMa, client);
    if (!sub) fail(404, 'Không tìm thấy phần đơn của Khu du lịch', ERROR_CODES.NOT_FOUND);
    const latest = await checkinModel.findLatestSubStatus(hdMa, kdlMa, client);
    if (latest?.trang_thai !== 'DA_THANH_TOAN') fail(422, 'Chỉ chốt hoàn tất phần đơn đang Đã thanh toán');
    const passed = await expiryModel.hasPassedLastShift(hdMa, kdlMa, client);
    if (!passed?.qua_gio) fail(422, 'Chưa qua giờ kết thúc ca phục vụ cuối cùng của Khu du lịch trong đơn');
    await statusService.finishSub(client, hdMa, kdlMa, 'KDL chốt hoàn tất quá giờ');
    return { hoan_thanh: true };
  });
}

module.exports = {
  listOrders,
  detail,
  checkin,
  undo,
  complete,
  scan,
  autoCompleteExpiredPaidSubOrders: statusService.autoCompleteExpiredPaidSubOrders,
};
