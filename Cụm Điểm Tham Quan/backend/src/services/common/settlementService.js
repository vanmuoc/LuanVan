const model = require('../../models/common/settlementModel');
const ticketModel = require('../../models/common/settlementTicketModel');
const dto = require('./settlementDto');
const { withTransaction } = require('../../shared/utils/tx');
const { nextCode } = require('../../shared/utils/codeGenerator');
const { toCents, fromCents } = require('../../shared/utils/money');
const { parsePageParams, buildMeta } = require('../../shared/utils/paging');
const {
  notFound, conflict, forbidden, invalid, decodeToken,
} = require('./refundSupport');

const normalizeStatus = (v) => (['chua', 'da'].includes(String(v || '').trim()) ? String(v).trim() : null);

function decodeHdList(tokens) {
  const hdList = (Array.isArray(tokens) ? tokens : []).map((t) => decodeToken(t, 'phần đơn'));
  return [...new Set(hdList)];
}

async function getKdlSettlement(kdlMa, query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const params = { trangthai: normalizeStatus(query.trangthai) };
  if (query.loai === 'tro-gia') {
    const [subsidyEligible, subsidyRows, total] = await Promise.all([
      model.listEligibleSubsidyRows(kdlMa),
      ticketModel.listSubsidyForKdlPage(kdlMa, params, limit, offset),
      ticketModel.countSubsidyForKdl(kdlMa, params),
    ]);
    return {
      cho_tra_tro_gia: subsidyEligible.map(dto.mapSubsidyRow),
      items: subsidyRows.map(dto.mapSubsidyTicket),
      tro_gia: subsidyRows.map(dto.mapSubsidyTicket),
      meta: buildMeta(page, pageSize, total),
    };
  }
  const [eligible, subsidyEligible, feeRows, total, subsidyRows] = await Promise.all([
    model.listEligibleFeeRows(kdlMa),
    model.listEligibleSubsidyRows(kdlMa),
    ticketModel.listFeeForKdl(kdlMa, params, limit, offset),
    ticketModel.countFeeForKdl(kdlMa, params),
    ticketModel.listSubsidyForKdl(kdlMa),
  ]);
  return {
    cho_thanh_toan: eligible.map(dto.mapFeeRow),
    cho_tra_tro_gia: subsidyEligible.map(dto.mapSubsidyRow),
    items: feeRows.map(dto.mapFeeTicket),
    phieu: feeRows.map(dto.mapFeeTicket),
    tro_gia: subsidyRows.map(dto.mapSubsidyTicket),
    meta: buildMeta(page, pageSize, total),
  };
}

async function createFeeTicket(kdlMa, payload) {
  const hdList = decodeHdList(payload.hd_tokens);
  if (!hdList.length) throw invalid('Vui lòng chọn ít nhất một phần đơn cần tất toán phí sàn', 'hd_tokens');
  return withTransaction(async (client) => {
    const payee = await ticketModel.findDefaultSanPayee(client);
    if (!payee) throw conflict('Sàn chưa cấu hình tài khoản nhận tiền mặc định có Webhook SePay');
    const locked = await model.lockSubs(kdlMa, hdList, client);
    if (locked.length !== hdList.length) {
      throw notFound('Không tìm thấy phần đơn thuộc Khu du lịch của bạn');
    }
    const eligible = await model.listEligibleFeeRows(kdlMa, client);
    const byId = new Map(eligible.map((row) => [row.hd_kdl_ma, row]));
    let total = 0n;
    for (const hdMa of hdList) {
      const row = byId.get(hdMa);
      if (!row) {
        throw conflict('Có phần đơn không còn đủ điều kiện tất toán phí sàn (đã gom phiếu, chưa hoàn thành, còn sự cố chưa xử lý hoặc không phát sinh phí)');
      }
      total += toCents(dto.feeTotal(row));
    }
    if (total <= 0n) throw conflict('Tổng phí sàn phải lớn hơn 0');
    const ma = await nextCode('PTTPS', 'phieutattoanphisan', 'pttps_ma', 6, client);
    await model.insertFeeTicket({
      ma, tongtien: fromCents(total), ghichu: payload.ghi_chu || null, kdl_ma: kdlMa,
      nhg_ma: payee.nhg_ma, stmdtdl_ma: payee.stmdtdl_ma, ttnt_stmdtdl_sotaikhoan: payee.sotaikhoan,
    }, client);
    await model.attachFee(ma, kdlMa, hdList, client);
    return { phieu: dto.mapFeeTicket(await ticketModel.findFeeTicket(ma, client)) };
  });
}

async function cancelFeeTicket(kdlMa, ma) {
  return withTransaction(async (client) => {
    const locked = await ticketModel.lockFeeTicket(ma, client);
    if (!locked) throw notFound('Không tìm thấy phiếu tất toán phí sàn');
    if (locked.kdl_ma !== kdlMa) throw forbidden('Phiếu tất toán phí sàn không thuộc Khu du lịch của bạn');
    if (locked.trangthai) throw conflict('Chỉ hủy được phiếu chưa thanh toán');
    await model.unlinkFee(ma, client);
    await model.deleteFeeUnpaid(ma, client);
    return { da_huy: ma };
  });
}

async function resolveSanId(stmdtdlMa, client) {
  const byId = stmdtdlMa ? await ticketModel.findSanById(stmdtdlMa, client) : null;
  const san = byId || await ticketModel.findFirstSan(client);
  if (!san) throw conflict('Không tìm thấy tài khoản Admin Sàn');
  return san.stmdtdl_ma;
}

async function getSanSubsidy(query = {}) {
  const { page, pageSize, limit, offset } = parsePageParams(query);
  const token = String(query.kdl_token || '').trim();
  const kdlMa = token ? decodeToken(token, 'Khu du lịch') : null;
  const params = { kdl_ma: kdlMa, trangthai: normalizeStatus(query.trangthai) };
  const [options, eligible, rows, total] = await Promise.all([
    ticketModel.listKdlOptions(),
    kdlMa ? model.listEligibleSubsidyRows(kdlMa) : Promise.resolve([]),
    ticketModel.listSubsidyForSan(params, limit, offset),
    ticketModel.countSubsidyForSan(params),
  ]);
  return {
    // Giữ nguyên token đang chọn (token mã hóa ngẫu nhiên theo request) để select không bị reset sau khi tải lại.
    kdl_options: options.map((row) => (
      token && kdlMa && row.kdl_ma === kdlMa
        ? { kdl_token: token, kdl_ten: row.kdl_ten }
        : dto.mapKdlOption(row)
    )),
    kdl_chon: token || null,
    cho_tra_tro_gia: eligible.map(dto.mapSubsidyRow),
    items: rows.map(dto.mapSubsidyTicket),
    phieu: rows.map(dto.mapSubsidyTicket),
    meta: buildMeta(page, pageSize, total),
  };
}

async function createSubsidyTicket(stmdtdlMa, payload) {
  const kdlMa = decodeToken(payload.kdl_token, 'Khu du lịch');
  const hdList = decodeHdList(payload.hd_tokens);
  if (!hdList.length) throw invalid('Vui lòng chọn ít nhất một phần đơn cần trả trợ giá', 'hd_tokens');
  return withTransaction(async (client) => {
    const sanMa = await resolveSanId(stmdtdlMa, client);
    const payee = await ticketModel.findDefaultKdlPayee(kdlMa, client);
    if (!payee) throw conflict('Khu du lịch chưa cấu hình tài khoản nhận tiền mặc định có Webhook SePay');
    const locked = await model.lockSubs(kdlMa, hdList, client);
    if (locked.length !== hdList.length) {
      throw notFound('Không tìm thấy phần đơn thuộc Khu du lịch đã chọn');
    }
    const eligible = await model.listEligibleSubsidyRows(kdlMa, client);
    const byId = new Map(eligible.map((row) => [row.hd_kdl_ma, row]));
    let total = 0n;
    for (const hdMa of hdList) {
      const row = byId.get(hdMa);
      if (!row) {
        throw conflict('Có phần đơn không còn đủ điều kiện trả trợ giá (đã gom phiếu, chưa hoàn thành hoặc không có giảm giá Sàn)');
      }
      total += toCents(row.hdtkdl_tongtiengiamsan);
    }
    if (total <= 0n) throw conflict('Tổng tiền trợ giá phải lớn hơn 0');
    const ma = await nextCode('PTTG', 'phieutrogiagiamgiasan', 'pttg_ma', 6, client);
    await model.insertSubsidyTicket({
      ma, tongtien: fromCents(total), ghichu: payload.ghi_chu || null, stmdtdl_ma: sanMa,
      kdl_ma: kdlMa, nhg_ma: payee.nhg_ma, ttnt_kdl_sotaikhoan: payee.sotaikhoan,
    }, client);
    await model.attachSubsidy(ma, kdlMa, hdList, client);
    return { phieu: dto.mapSubsidyTicket(await ticketModel.findSubsidyTicket(ma, client)) };
  });
}

async function cancelSubsidyTicket(ma) {
  return withTransaction(async (client) => {
    const locked = await ticketModel.lockSubsidyTicket(ma, client);
    if (!locked) throw notFound('Không tìm thấy phiếu trợ giá');
    if (locked.trangthai) throw conflict('Chỉ hủy được phiếu chưa thanh toán');
    await model.unlinkSubsidy(ma, client);
    await model.deleteSubsidyUnpaid(ma, client);
    return { da_huy: ma };
  });
}

module.exports = {
  getKdlSettlement, createFeeTicket, cancelFeeTicket,
  getSanSubsidy, createSubsidyTicket, cancelSubsidyTicket,
};
