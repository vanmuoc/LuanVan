const readModel = require('../../models/kh/khOrderReadModel');
const ticketModel = require('../../models/kh/khTicketReadModel');
const incidentRefundService = require('../common/incidentRefundService');
const { encodeEntitySlug, decodeEntitySlug } = require('../../shared/utils/slugToken');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const { fail } = require('./checkoutShared');
const { ERROR_CODES } = require('../../shared/errors/codes');
const { describePayment } = require('./orderPaymentWindowHelper');

const STATUSES = new Set(['CHO_THANH_TOAN', 'DA_THANH_TOAN', 'HOAN_THANH', 'DA_HUY']);

function mapListItem(row) {
  return {
    hd_token: encodeEntitySlug(row.lt_ten, row.hd_kdl_ma),
    thoidiemlap: row.hd_kdl_thoidiemlap,
    lt_ten: row.lt_ten,
    lt_ngaybatdau: row.lt_ngaybatdau,
    lt_ngayketthuc: row.lt_ngayketthuc,
    tong_tien: row.hd_kdl_tongtienthanhtoan,
    trang_thai: row.trangthai,
    thoidiem_trangthai: row.thoidiemtrangthai,
  };
}

async function list(khMa, query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const rawStatus = String(query.trangthai || '').trim();
  const status = STATUSES.has(rawStatus) ? rawStatus : null;
  const [rows, total] = await Promise.all([
    readModel.listByCustomer(khMa, { status, limit, offset }),
    readModel.countByCustomer(khMa, status),
  ]);
  return { items: rows.map(mapListItem), meta: buildMeta(page, pageSize, total) };
}

function groupItems(lines) {
  const map = new Map();
  for (const line of lines) {
    if (!map.has(line.kdl_ma)) map.set(line.kdl_ma, []);
    map.get(line.kdl_ma).push({
      loai: line.loai,
      ten: line.ten,
      slug: encodeEntitySlug(line.ten, line.ma),
      dtv_ten: line.dtv_ten,
      kgpvkdl_ten: line.kgpvkdl_ten,
      ngay: line.ngay,
      gio: line.gio,
      soluong: Number(line.soluong),
      dongia: line.snapshot_dongia,
      thanhtien: line.snapshot_thanhtien,
    });
  }
  return map;
}

function groupTickets(tickets) {
  const map = new Map();
  for (const t of tickets) {
    if (!map.has(t.kdl_ma)) map.set(t.kdl_ma, []);
    map.get(t.kdl_ma).push({
      ma_ve: t.ma_ve,
      loai: t.loai,
      ten: t.ten,
      slug: encodeEntitySlug(t.ten, t.ma),
      ngay: t.ngay,
      gio: t.gio,
      dtv_ten: t.dtv_ten,
      da_checkin: Boolean(t.checkin),
      thoidiem_checkin: t.checkin,
    });
  }
  return map;
}

function groupStatuses(rows) {
  const latest = new Map();
  const history = new Map();
  for (const row of rows) {
    if (!history.has(row.kdl_ma)) history.set(row.kdl_ma, []);
    history.get(row.kdl_ma).push({ trang_thai: row.ttd_ma, thoidiem: row.thoidiem, ghichu: row.ghichu });
    latest.set(row.kdl_ma, row.ttd_ma);
  }
  return { latest, history };
}

async function detail(khMa, hdToken) {
  let hdMa;
  try {
    hdMa = decodeEntitySlug(hdToken);
  } catch (_) {
    throw fail(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy hóa đơn');
  }
  const order = await readModel.findOwnedOrder(hdMa, khMa);
  if (!order) throw fail(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy hóa đơn');
  const [subOrders, parentStatuses, subStatuses, lines, tickets, banks] = await Promise.all([
    readModel.listSubOrders(hdMa),
    readModel.listParentStatuses(hdMa),
    readModel.listSubStatuses(hdMa),
    readModel.loadOrderLines(order.lt_ma),
    ticketModel.listOrderTickets(order.lt_ma),
    readModel.listBankInfos(hdMa),
  ]);
  const extras = await incidentRefundService.loadOrderExtras(hdMa);
  const itemsByKdl = groupItems(lines);
  const ticketsByKdl = groupTickets(tickets);
  const { latest, history } = groupStatuses(subStatuses);
  const bankByKdl = new Map(banks.map((bank) => [bank.kdl_ma, bank]));
  const trangThai = parentStatuses.at(-1)?.ttd_ma || 'CHO_THANH_TOAN';
  const payment = describePayment(order, latest, subOrders, trangThai);
  return {
    hd_token: encodeEntitySlug(order.lt_ten, order.hd_kdl_ma),
    thoidiemlap: order.hd_kdl_thoidiemlap,
    ghichu: order.hd_kdl_ghichu,
    trang_thai: trangThai,
    ...payment,
    lt: {
      lt_ten: order.lt_ten,
      lt_ngaybatdau: order.lt_ngaybatdau,
      lt_ngayketthuc: order.lt_ngayketthuc,
    },
    tong: {
      tong_dich_vu: order.hd_kdl_tongtiendichvu,
      tong_diem_tham_quan: order.hd_kdl_tongtiendiemthamquan,
      phu_phi: order.hd_kdl_tongtienphuphi,
      giam_kdl: order.hd_kdl_tongtiengiamkdl,
      giam_san: order.hd_kdl_tongtiengiamsan,
      thanh_toan: order.hd_kdl_tongtienthanhtoan,
    },
    lich_su: parentStatuses.map((row) => ({
      trang_thai: row.ttd_ma,
      thoidiem: row.thoidiem,
      ghichu: row.ghichu,
    })),
    don_con: subOrders.map((sub) => {
      const bank = bankByKdl.get(sub.kdl_ma);
      const subStatus = latest.get(sub.kdl_ma) || 'CHO_THANH_TOAN';
      return {
        kdl_slug: encodeEntitySlug(sub.kdl_ten, sub.kdl_ma),
        kdl_ten: sub.kdl_ten,
        trang_thai: subStatus,
        co_the_thanh_toan: subStatus === 'CHO_THANH_TOAN' && payment.co_the_thanh_toan,
        tong_dich_vu: sub.hdtkdl_tongtiendichvu,
        tong_diem_tham_quan: sub.hdtkdl_tongtiendiemthamquan,
        giam_kdl: sub.hdtkdl_tongtiengiamkdl,
        giam_san: sub.hdtkdl_tongtiengiamsan,
        phu_phi: sub.hdtkdl_tongtienphuphi,
        thanh_toan: sub.hdtkdl_tongtienthanhtoan,
        ma_doi_soat: sub.hdtkdl_madoisoat,
        ngan_hang: bank
          ? {
            ten: bank.nhg_ten,
            bin: bank.nhg_bin,
            so_tai_khoan: bank.ttnt_kdl_sotaikhoan,
            ten_chu_tk: bank.ttnt_kdl_tenchutaikhoan,
          }
          : null,
        items: itemsByKdl.get(sub.kdl_ma) || [],
        ve: ticketsByKdl.get(sub.kdl_ma) || [],
        lich_su: history.get(sub.kdl_ma) || [],
        ...extras(sub.kdl_ma),
      };
    }),
  };
}

module.exports = { list, detail };
