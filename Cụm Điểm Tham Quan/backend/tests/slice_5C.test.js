process.env.NODE_ENV = 'test';

/**
 * Gói 5C - Quyết toán 2 chiều tự động qua SePay ([KDL-19], [SAN-15], [SAN-09]).
 * Mock tầng model (không dùng DB thật), 1 test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');

const settlementModel = require('../src/models/common/settlementModel');
const ticketModel = require('../src/models/common/settlementTicketModel');
const webhookModel = require('../src/models/common/sepayWebhookModel');
const notification = require('../src/shared/services/notificationService');

const settlementService = require('../src/services/common/settlementService');
const settlementWebhook = require('../src/services/common/settlementWebhookService');
const sepayService = require('../src/services/common/sepayWebhookService');
const dto = require('../src/services/common/settlementDto');
const { encodeEntitySlug, decodeEntitySlug } = require('../src/shared/utils/slugToken');

const KDL = 'KDL000001';
const KDL2 = 'KDL000002';
const SAN = 'SAN000001';
const HD = 'HD000001';
const HD2 = 'HD000002';
const SAN_OWNER = {
  loai: 'san', owner_ma: SAN, sotaikhoan: '0123456789999', secret: 's3cret', nhg_ma: 'NHG000002',
};
const KDL_OWNER = {
  loai: 'kdl', owner_ma: KDL, sotaikhoan: '1903888999001', secret: 's3cret', nhg_ma: 'NHG000001',
};
const SAN_PAYEE = {
  loai: 'san', owner_ma: SAN, sotaikhoan: '0123456789999', secret: 's3cret',
  nhg_ma: 'NHG000002', stmdtdl_ma: SAN, ten_chu_tk: 'SAN TMDT DU LICH VIET NAM',
  nhg_ten: 'Ngân hàng Á Châu', nhg_bin: '970416',
};
const KDL_PAYEE = {
  loai: 'kdl', owner_ma: KDL, sotaikhoan: '1903888999001', secret: 's3cret',
  nhg_ma: 'NHG000001', kdl_ma: KDL, ten_chu_tk: 'LANG DU LICH MY KHANH',
  nhg_ten: 'Ngân hàng TMCP Kỹ Thương', nhg_bin: '970407',
};

function feeTicketRow(over = {}) {
  return {
    pttps_ma: 'PTTPS000001',
    pttps_thoidiemtao: new Date('2026-12-26T01:00:00Z'),
    pttps_tongtien: '150000.30',
    pttps_trangthai: false,
    pttps_thoidiemthanhtoan: null,
    pttps_ghichu: 'Tất toán tháng 12',
    kdl_ma: KDL,
    kdl_ten: 'Làng Du lịch Mỹ Khánh',
    nhg_ma: 'NHG000002',
    stmdtdl_ma: SAN,
    ttnt_stmdtdl_sotaikhoan: '0123456789999',
    nhg_ten: 'Ngân hàng Á Châu',
    nhg_bin: '970416',
    ten_chu_tk: 'SAN TMDT DU LICH VIET NAM',
    so_don: '2',
    ...over,
  };
}

function subsidyTicketRow(over = {}) {
  return {
    pttg_ma: 'PTTG000001',
    pttg_thoidiemtao: new Date('2026-12-26T02:00:00Z'),
    pttg_tongtien: '30000.50',
    pttg_trangthai: false,
    pttg_thoidiemthanhtoan: null,
    pttg_ghichu: 'Trợ giá tháng 12',
    stmdtdl_ma: SAN,
    kdl_ma: KDL,
    kdl_ten: 'Làng Du lịch Mỹ Khánh',
    nhg_ma: 'NHG000001',
    ttnt_kdl_sotaikhoan: '1903888999001',
    nhg_ten: 'Ngân hàng TMCP Kỹ Thương',
    nhg_bin: '970407',
    ten_chu_tk: 'LANG DU LICH MY KHANH',
    so_don: '1',
    ...over,
  };
}

function feeLock(over = {}) {
  return {
    pttps_ma: 'PTTPS000001',
    tongtien: '150000.30',
    trangthai: false,
    kdl_ma: KDL,
    kdl_ten: 'Làng Du lịch Mỹ Khánh',
    stmdtdl_ma: SAN,
    nhg_ma: 'NHG000002',
    ttnt_stmdtdl_sotaikhoan: '0123456789999',
    ...over,
  };
}

function subsidyLock(over = {}) {
  return {
    pttg_ma: 'PTTG000001',
    tongtien: '30000.50',
    trangthai: false,
    kdl_ma: KDL,
    kdl_ten: 'Làng Du lịch Mỹ Khánh',
    stmdtdl_ma: SAN,
    nhg_ma: 'NHG000001',
    ttnt_kdl_sotaikhoan: '1903888999001',
    ...over,
  };
}

function feeEligibleRow(over = {}) {
  return {
    hd_kdl_ma: HD,
    kdl_ma: KDL,
    hdtkdl_madoisoat: 'HDKDL000001',
    hdtkdl_tongtienchieckhaudv: '100000.10',
    hdtkdl_tongtienchieckhaudtq: '50000.20',
    hdtkdl_tongtienphuphi: '0.00',
    hd_kdl_thoidiemlap: new Date('2026-12-20T01:00:00Z'),
    lt_ten: 'Chuyến miền Tây',
    kh_ten: 'Nguyễn Văn A',
    trangthai: 'HOAN_THANH',
    thoidiem_trangthai: new Date('2026-12-21T01:00:00Z'),
    ...over,
  };
}

function subsidyEligibleRow(over = {}) {
  return {
    hd_kdl_ma: HD,
    kdl_ma: KDL,
    hdtkdl_madoisoat: 'HDKDL000001',
    hdtkdl_tongtiengiamsan: '30000.50',
    hdtkdl_tongtienthanhtoan: '187000.00',
    hd_kdl_thoidiemlap: new Date('2026-12-20T01:00:00Z'),
    lt_ten: 'Chuyến miền Tây',
    kh_ten: 'Nguyễn Văn A',
    trangthai: 'HOAN_THANH',
    thoidiem_trangthai: new Date('2026-12-21T01:00:00Z'),
    ...over,
  };
}

function fakeClient(captured) {
  return {
    query: async (sql, params) => {
      captured.sql.push({ sql, params });
      if (/AS max_num FROM/.test(sql)) {
        const table = (String(sql).match(/FROM\s+([a-z_]+)\s*$/i) || [])[1] || 'x';
        captured.counters[table] = (captured.counters[table] || 0) + 1;
        return { rows: [{ max_num: String(captured.counters[table] - 1) }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    },
    release: () => { captured.released += 1; },
  };
}

function newCaptured() {
  return {
    sql: [], counters: {}, released: 0,
    insertedFee: [], insertedSubsidy: [], attachFee: [], attachSubsidy: [],
    unlinkFee: [], unlinkSubsidy: [], deleteFee: [], deleteSubsidy: [],
    feeListArgs: null, subsidyListArgs: null, scopeCalls: [],
    gdsp: [], result: [], notify: [],
    lockFee: [], lockSubsidy: [], paidFee: [], paidSubsidy: [],
    owner: SAN_OWNER,
    feeTicket: feeLock(),
    subsidyTicket: subsidyLock(),
  };
}

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

function serviceMocks(captured, over = {}) {
  return [
    [settlementModel, 'listEligibleFeeRows', async (kdlMa) => {
      captured.scopeCalls.push(['fee', kdlMa]);
      return over.feeRows ?? [feeEligibleRow()];
    }],
    [settlementModel, 'listEligibleSubsidyRows', async (kdlMa) => {
      captured.scopeCalls.push(['subsidy', kdlMa]);
      return over.subsidyRows ?? [subsidyEligibleRow()];
    }],
    [settlementModel, 'lockSubs', async (kdlMa, hdList) => {
      if (over.locked) return over.locked(kdlMa, hdList);
      return hdList.map((hd) => ({ hd_kdl_ma: hd, kdl_ma: kdlMa }));
    }],
    [settlementModel, 'insertFeeTicket', async (data) => captured.insertedFee.push(data)],
    [settlementModel, 'insertSubsidyTicket', async (data) => captured.insertedSubsidy.push(data)],
    [settlementModel, 'attachFee', async (...args) => captured.attachFee.push(args)],
    [settlementModel, 'attachSubsidy', async (...args) => captured.attachSubsidy.push(args)],
    [settlementModel, 'unlinkFee', async (ma) => captured.unlinkFee.push(ma)],
    [settlementModel, 'unlinkSubsidy', async (ma) => captured.unlinkSubsidy.push(ma)],
    [settlementModel, 'deleteFeeUnpaid', async (ma) => captured.deleteFee.push(ma)],
    [settlementModel, 'deleteSubsidyUnpaid', async (ma) => captured.deleteSubsidy.push(ma)],
    [ticketModel, 'findFeeTicket', async () => over.feeTicket ?? feeTicketRow()],
    [ticketModel, 'findSubsidyTicket', async () => over.subsidyTicket ?? subsidyTicketRow()],
    [ticketModel, 'listFeeForKdl', async (...args) => {
      captured.feeListArgs = args;
      return [feeTicketRow()];
    }],
    [ticketModel, 'countFeeForKdl', async () => over.feeCount ?? 1],
    [ticketModel, 'listSubsidyForKdl', async () => [subsidyTicketRow()]],
    [ticketModel, 'listSubsidyForSan', async (...args) => {
      captured.subsidyListArgs = args;
      return [subsidyTicketRow()];
    }],
    [ticketModel, 'countSubsidyForSan', async () => over.subsidyCount ?? 1],
    [ticketModel, 'findDefaultSanPayee', async () => ('sanPayee' in over ? over.sanPayee : SAN_PAYEE)],
    [ticketModel, 'findDefaultKdlPayee', async () => ('kdlPayee' in over ? over.kdlPayee : KDL_PAYEE)],
    [ticketModel, 'findSanById', async (ma) => (over.sanMissing ? null : { stmdtdl_ma: ma })],
    [ticketModel, 'findFirstSan', async () => ({ stmdtdl_ma: over.firstSan ?? SAN })],
    [ticketModel, 'listKdlOptions', async () => [{ kdl_ma: KDL, kdl_ten: 'Làng Du lịch Mỹ Khánh' }]],
    [ticketModel, 'lockFeeTicket', async () => {
      if (over.lockFee !== undefined) return over.lockFee;
      return { pttps_ma: 'PTTPS000001', pttps_trangthai: false, kdl_ma: KDL, stmdtdl_ma: SAN };
    }],
    [ticketModel, 'lockSubsidyTicket', async () => {
      if (over.lockSubsidy !== undefined) return over.lockSubsidy;
      return { pttg_ma: 'PTTG000001', pttg_trangthai: false, kdl_ma: KDL, stmdtdl_ma: SAN };
    }],
    [db, 'connect', async () => fakeClient(captured)],
  ];
}

function webhookPayload(over = {}) {
  return {
    id: 'SEPAY-5C-1', gateway: 'Vietcombank', accountNumber: '0123456789999',
    code: 'PTTPS000001', content: 'KDL thanh toan PTTPS000001', transferType: 'IN',
    transferAmount: '150000', referenceCode: 'FT5C1', transactionDate: '2026-12-26 10:00:00',
    ...over,
  };
}

function webhookMocks(captured, over = {}) {
  return [
    [webhookModel, 'findPayeeByToken', async () => ('owner' in over ? over.owner : captured.owner)],
    [webhookModel, 'insertTransaction', async (data) => {
      captured.gdsp.push(data);
      return over.dup ? null : { gdsp_ma: data.gdsp_ma };
    }],
    [webhookModel, 'updateResult', async (...args) => captured.result.push(args.slice(0, 4))],
    [ticketModel, 'lockFeeTicket', async (ma, client) => {
      captured.lockFee.push([ma, Boolean(client)]);
      return over.noFeeTicket ? null : ('feeTicket' in over ? over.feeTicket : captured.feeTicket);
    }],
    [ticketModel, 'lockSubsidyTicket', async (ma, client) => {
      captured.lockSubsidy.push([ma, Boolean(client)]);
      return over.noSubsidyTicket ? null : ('subsidyTicket' in over ? over.subsidyTicket : captured.subsidyTicket);
    }],
    [settlementModel, 'markFeePaid', async (ma, client) => captured.paidFee.push([ma, Boolean(client)])],
    [settlementModel, 'markSubsidyPaid', async (ma, client) => captured.paidSubsidy.push([ma, Boolean(client)])],
    [notification, 'notifyKdl', async (data) => captured.notify.push(['kdl', data])],
    [notification, 'notifySan', async (data) => captured.notify.push(['san', data])],
    [notification, 'notifyKh', async (data) => captured.notify.push(['kh', data])],
    [db, 'connect', async () => fakeClient(captured)],
  ];
}

test('5C.1 DTO: cộng tiền BigInt chính xác, ẩn khóa nội bộ, chỉ mở pttps_ma/pttg_ma/ma đối soát', () => {
  assert.equal(dto.feeTotal({
    hdtkdl_tongtienchieckhaudv: '0.10', hdtkdl_tongtienchieckhaudtq: '0.20',
  }), '0.30');
  assert.equal(dto.feeTotal({
    hdtkdl_tongtienchieckhaudv: '100000.10', hdtkdl_tongtienchieckhaudtq: '50000.20',
  }), '150000.30');

  const feeRow = dto.mapFeeRow(feeEligibleRow());
  assert.equal(decodeEntitySlug(feeRow.hd_token), HD);
  assert.equal(feeRow.ma_doi_soat, 'HDKDL000001');
  assert.equal(feeRow.phi_san, '150000.30');
  assert.equal(feeRow.chiet_khau_dv, '100000.10');
  assert.ok(Object.keys(feeRow).every((k) => !k.endsWith('_ma')));

  const cancelledRow = dto.mapFeeRow(feeEligibleRow({
    trangthai: 'DA_HUY', hdtkdl_tongtienphuphi: '50000.00', hdtkdl_tienkdlthucnhan: '45000.00',
  }));
  assert.equal(cancelledRow.phi_san, '5000.00');
  assert.equal(cancelledRow.chiet_khau_dv, '0.00');
  assert.equal(cancelledRow.chiet_khau_dtq, '0.00');
  assert.equal(cancelledRow.phu_phi, '50000.00');
  assert.equal(dto.feeTotal({
    trangthai: 'DA_HUY', hdtkdl_tongtienphuphi: '1000.00', hdtkdl_tienkdlthucnhan: '1000.00',
  }), '0.00');

  const subsidyRow = dto.mapSubsidyRow(subsidyEligibleRow());
  assert.equal(decodeEntitySlug(subsidyRow.hd_token), HD);
  assert.equal(subsidyRow.giam_san, '30000.50');

  const feeTicket = dto.mapFeeTicket(feeTicketRow());
  assert.equal(feeTicket.pttps_ma, 'PTTPS000001');
  assert.equal(feeTicket.da_thanh_toan, false);
  assert.equal(feeTicket.so_don, 2);
  assert.equal(feeTicket.ngan_hang.bin, '970416');
  assert.equal(feeTicket.ngan_hang.so_tai_khoan, '0123456789999');
  assert.equal(decodeEntitySlug(feeTicket.kdl_slug), KDL);
  assert.ok(Object.keys(feeTicket).every((k) => k === 'pttps_ma' || !k.endsWith('_ma')));
  assert.ok(!JSON.stringify(feeTicket).includes('SAN000001'));
  assert.ok(!JSON.stringify(feeTicket).includes('KDL000001'));

  const subsidyTicket = dto.mapSubsidyTicket(subsidyTicketRow({ pttg_trangthai: true }));
  assert.equal(subsidyTicket.pttg_ma, 'PTTG000001');
  assert.equal(subsidyTicket.da_thanh_toan, true);
  assert.equal(decodeEntitySlug(subsidyTicket.kdl_slug), KDL);
  assert.ok(Object.keys(subsidyTicket).every((k) => k === 'pttg_ma' || !k.endsWith('_ma')));
  assert.ok(!JSON.stringify(subsidyTicket).includes('KDL000001'));

  const opt = dto.mapKdlOption({ kdl_ma: KDL, kdl_ten: 'Làng Du lịch Mỹ Khánh' });
  assert.equal(decodeEntitySlug(opt.kdl_token), KDL);
  assert.ok(Object.keys(opt).every((k) => !k.endsWith('_ma')));
});

test('5C.2 Tổng quan KDL: lọc theo kdl_ma, chuẩn hóa trạng thái, phân trang và danh sách chờ trợ giá', async () => {
  const captured = newCaptured();
  const result = await withPatches(serviceMocks(captured), () => settlementService.getKdlSettlement(KDL, {
    page: '2', pageSize: '5', trangthai: 'chua',
  }));
  assert.equal(result.cho_thanh_toan.length, 1);
  assert.equal(result.cho_thanh_toan[0].phi_san, '150000.30');
  assert.equal(result.cho_tra_tro_gia.length, 1);
  assert.equal(result.cho_tra_tro_gia[0].giam_san, '30000.50');
  assert.equal(result.phieu[0].pttps_ma, 'PTTPS000001');
  assert.equal(decodeEntitySlug(result.phieu[0].kdl_slug), KDL);
  assert.equal(result.tro_gia[0].pttg_ma, 'PTTG000001');
  assert.deepEqual(result.meta, { page: 2, pageSize: 5, total: 1, totalPages: 1 });
  assert.deepEqual(captured.scopeCalls, [['fee', KDL], ['subsidy', KDL]]);
  assert.equal(captured.feeListArgs[0], KDL);
  assert.deepEqual(captured.feeListArgs[1], { trangthai: 'chua' });
  assert.equal(captured.feeListArgs[2], 5);
  assert.equal(captured.feeListArgs[3], 5);

  const captured2 = newCaptured();
  await withPatches(serviceMocks(captured2), () => settlementService.getKdlSettlement(KDL, { trangthai: 'la' }));
  assert.deepEqual(captured2.feeListArgs[1], { trangthai: null });
});

test('5C.3 KDL tạo phiếu PTTPS: cộng BigInt, mã PTTPS, gắn đúng phần đơn, chặn rỗng/lạ/không đủ điều kiện', async () => {
  const captured = newCaptured();
  const rows = [
    feeEligibleRow(),
    feeEligibleRow({
      hd_kdl_ma: HD2, hdtkdl_madoisoat: 'HDKDL000002',
      hdtkdl_tongtienchieckhaudv: '20000.00', hdtkdl_tongtienchieckhaudtq: '1000.30',
    }),
  ];
  const t1 = encodeEntitySlug('don', HD);
  const t2 = encodeEntitySlug('don', HD2);
  const result = await withPatches(serviceMocks(captured, { feeRows: rows }), () => settlementService.createFeeTicket(KDL, {
    hd_tokens: [t1, t2, t1], ghi_chu: 'Gom 2 đơn',
  }));
  assert.equal(captured.insertedFee.length, 1);
  assert.equal(captured.insertedFee[0].ma, 'PTTPS000001');
  assert.equal(captured.insertedFee[0].tongtien, '171000.60');
  assert.equal(captured.insertedFee[0].ghichu, 'Gom 2 đơn');
  assert.equal(captured.insertedFee[0].kdl_ma, KDL);
  assert.equal(captured.insertedFee[0].nhg_ma, 'NHG000002');
  assert.equal(captured.insertedFee[0].stmdtdl_ma, SAN);
  assert.equal(captured.insertedFee[0].ttnt_stmdtdl_sotaikhoan, '0123456789999');
  assert.deepEqual(captured.attachFee, [['PTTPS000001', KDL, [HD, HD2], captured.attachFee[0][3]]]);
  assert.equal(result.phieu.pttps_ma, 'PTTPS000001');
  assert.ok(captured.sql.some((s) => s.sql === 'COMMIT'));
  assert.equal(captured.released, 1);

  const cancelled = newCaptured();
  await withPatches(serviceMocks(cancelled, {
    feeRows: [feeEligibleRow({
      trangthai: 'DA_HUY', hdtkdl_tongtienphuphi: '50000.00', hdtkdl_tienkdlthucnhan: '45000.00',
    })],
  }), () => settlementService.createFeeTicket(KDL, { hd_tokens: [t1] }));
  assert.equal(cancelled.insertedFee[0].tongtien, '5000.00');

  const empty = newCaptured();
  await withPatches(serviceMocks(empty), async () => {
    await assert.rejects(
      () => settlementService.createFeeTicket(KDL, { hd_tokens: [] }),
      (err) => err.status === 422
    );
  });
  assert.equal(empty.insertedFee.length, 0);

  const foreign = newCaptured();
  await withPatches(serviceMocks(foreign, { locked: () => [] }), async () => {
    await assert.rejects(
      () => settlementService.createFeeTicket(KDL, { hd_tokens: [t1] }),
      (err) => err.status === 404
    );
  });
  assert.equal(foreign.insertedFee.length, 0);

  const ineligible = newCaptured();
  await withPatches(serviceMocks(ineligible, { feeRows: [] }), async () => {
    await assert.rejects(
      () => settlementService.createFeeTicket(KDL, { hd_tokens: [t1] }),
      (err) => err.status === 409 && /không còn đủ điều kiện/.test(err.message)
    );
  });
  assert.equal(ineligible.insertedFee.length, 0);
  assert.ok(ineligible.sql.some((s) => s.sql === 'ROLLBACK'));

  const noPayee = newCaptured();
  await withPatches(serviceMocks(noPayee, { sanPayee: null }), async () => {
    await assert.rejects(
      () => settlementService.createFeeTicket(KDL, { hd_tokens: [t1] }),
      (err) => err.status === 409 && /tài khoản nhận tiền mặc định/.test(err.message)
    );
  });
  assert.equal(noPayee.insertedFee.length, 0);
});

test('5C.4 KDL hủy phiếu PTTPS: chỉ phiếu chưa thanh toán & thuộc KDL của mình', async () => {
  const captured = newCaptured();
  const result = await withPatches(serviceMocks(captured), () => settlementService.cancelFeeTicket(KDL, 'PTTPS000001'));
  assert.deepEqual(result, { da_huy: 'PTTPS000001' });
  assert.deepEqual(captured.unlinkFee, ['PTTPS000001']);
  assert.deepEqual(captured.deleteFee, ['PTTPS000001']);

  const paid = newCaptured();
  await withPatches(serviceMocks(paid, {
    lockFee: feeLock({ trangthai: true }),
  }), async () => {
    await assert.rejects(
      () => settlementService.cancelFeeTicket(KDL, 'PTTPS000001'),
      (err) => err.status === 409 && /chưa thanh toán/.test(err.message)
    );
  });
  assert.equal(paid.unlinkFee.length, 0);
  assert.equal(paid.deleteFee.length, 0);

  const foreign = newCaptured();
  await withPatches(serviceMocks(foreign, {
    lockFee: feeLock({ kdl_ma: KDL2 }),
  }), async () => {
    await assert.rejects(
      () => settlementService.cancelFeeTicket(KDL, 'PTTPS000001'),
      (err) => err.status === 403
    );
  });
  assert.equal(foreign.unlinkFee.length, 0);

  const missing = newCaptured();
  await withPatches(serviceMocks(missing, { lockFee: null }), async () => {
    await assert.rejects(
      () => settlementService.cancelFeeTicket(KDL, 'PTTPS999999'),
      (err) => err.status === 404
    );
  });
});

test('5C.5 Tổng quan Sàn: chọn KDL, danh sách chờ trợ giá + lịch sử PTTG, lọc trạng thái', async () => {
  const captured = newCaptured();
  const token = encodeEntitySlug('lang-du-lich-my-khanh', KDL);
  const result = await withPatches(serviceMocks(captured), () => settlementService.getSanSubsidy({
    kdl_token: token, trangthai: 'da', pageSize: '10',
  }));
  assert.equal(result.kdl_options.length, 1);
  assert.equal(decodeEntitySlug(result.kdl_options[0].kdl_token), KDL);
  assert.equal(result.kdl_chon, token);
  assert.equal(result.cho_tra_tro_gia.length, 1);
  assert.equal(result.cho_tra_tro_gia[0].giam_san, '30000.50');
  assert.equal(result.phieu[0].pttg_ma, 'PTTG000001');
  assert.deepEqual(captured.scopeCalls, [['subsidy', KDL]]);
  assert.deepEqual(captured.subsidyListArgs[0], { kdl_ma: KDL, trangthai: 'da' });
  assert.equal(captured.subsidyListArgs[1], 10);
  assert.equal(captured.subsidyListArgs[2], 0);

  const noKdl = newCaptured();
  const all = await withPatches(serviceMocks(noKdl), () => settlementService.getSanSubsidy({}));
  assert.equal(all.cho_tra_tro_gia.length, 0);
  assert.equal(all.kdl_chon, null);
  assert.deepEqual(noKdl.scopeCalls, []);
  assert.deepEqual(noKdl.subsidyListArgs[0], { kdl_ma: null, trangthai: null });

  await withPatches(serviceMocks(newCaptured()), async () => {
    await assert.rejects(
      () => settlementService.getSanSubsidy({ kdl_token: 'token-hong' }),
      (err) => err.status === 404
    );
  });
});

test('5C.6 Sàn tạo/hủy phiếu PTTG: gắn stmdtdl_ma, cộng BigInt, chặn khác KDL/đã trả', async () => {
  const captured = newCaptured();
  const token = encodeEntitySlug('lang-du-lich-my-khanh', KDL);
  const hdToken = encodeEntitySlug('don', HD);
  const result = await withPatches(serviceMocks(captured, {
    subsidyRows: [
      subsidyEligibleRow(),
      subsidyEligibleRow({ hd_kdl_ma: HD2, hdtkdl_tongtiengiamsan: '1000.05' }),
    ],
  }), () => settlementService.createSubsidyTicket(SAN, {
    kdl_token: token, hd_tokens: [hdToken, encodeEntitySlug('don', HD2)], ghi_chu: 'Trợ giá 2 đơn',
  }));
  assert.equal(captured.insertedSubsidy.length, 1);
  const inserted = captured.insertedSubsidy[0];
  assert.equal(inserted.ma, 'PTTG000001');
  assert.equal(inserted.tongtien, '31000.55');
  assert.equal(inserted.ghichu, 'Trợ giá 2 đơn');
  assert.equal(inserted.stmdtdl_ma, SAN);
  assert.equal(inserted.kdl_ma, KDL);
  assert.equal(inserted.nhg_ma, 'NHG000001');
  assert.equal(inserted.ttnt_kdl_sotaikhoan, '1903888999001');
  assert.deepEqual(captured.attachSubsidy, [['PTTG000001', KDL, [HD, HD2], captured.attachSubsidy[0][3]]]);
  assert.equal(result.phieu.pttg_ma, 'PTTG000001');

  const fallback = newCaptured();
  await withPatches(serviceMocks(fallback, { sanMissing: true, firstSan: 'SAN000009' }), () =>
    settlementService.createSubsidyTicket('SAN-KHAC', { kdl_token: token, hd_tokens: [hdToken] }));
  assert.equal(fallback.insertedSubsidy[0].stmdtdl_ma, 'SAN000009');

  const otherKdl = newCaptured();
  await withPatches(serviceMocks(otherKdl, { locked: () => [] }), async () => {
    await assert.rejects(
      () => settlementService.createSubsidyTicket(SAN, { kdl_token: token, hd_tokens: [hdToken] }),
      (err) => err.status === 404
    );
  });
  assert.equal(otherKdl.insertedSubsidy.length, 0);

  const ineligible = newCaptured();
  await withPatches(serviceMocks(ineligible, { subsidyRows: [] }), async () => {
    await assert.rejects(
      () => settlementService.createSubsidyTicket(SAN, { kdl_token: token, hd_tokens: [hdToken] }),
      (err) => err.status === 409 && /không còn đủ điều kiện trả trợ giá/.test(err.message)
    );
  });
  assert.equal(ineligible.insertedSubsidy.length, 0);

  const noPayee = newCaptured();
  await withPatches(serviceMocks(noPayee, { kdlPayee: null }), async () => {
    await assert.rejects(
      () => settlementService.createSubsidyTicket(SAN, { kdl_token: token, hd_tokens: [hdToken] }),
      (err) => err.status === 409 && /tài khoản nhận tiền mặc định/.test(err.message)
    );
  });
  assert.equal(noPayee.insertedSubsidy.length, 0);

  const empty = newCaptured();
  await withPatches(serviceMocks(empty), async () => {
    await assert.rejects(
      () => settlementService.createSubsidyTicket(SAN, { kdl_token: token, hd_tokens: [] }),
      (err) => err.status === 422
    );
  });

  const cancelled = newCaptured();
  const can = await withPatches(serviceMocks(cancelled), () => settlementService.cancelSubsidyTicket('PTTG000001'));
  assert.deepEqual(can, { da_huy: 'PTTG000001' });
  assert.deepEqual(cancelled.unlinkSubsidy, ['PTTG000001']);
  assert.deepEqual(cancelled.deleteSubsidy, ['PTTG000001']);

  const paid = newCaptured();
  await withPatches(serviceMocks(paid, {
    lockSubsidy: subsidyLock({ trangthai: true }),
  }), async () => {
    await assert.rejects(
      () => settlementService.cancelSubsidyTicket('PTTG000001'),
      (err) => err.status === 409
    );
  });
  assert.equal(paid.unlinkSubsidy.length, 0);
});

test('5C.7 Webhook PTTPS khớp: xác nhận SePay, bật trangthai, báo KDL & Sàn', async () => {
  const captured = newCaptured();
  const result = await withPatches(webhookMocks(captured), () =>
    sepayService.handle('tok-san', 'Apikey s3cret', webhookPayload({ transferAmount: '200000' })));
  assert.equal(result.duplicated, false);
  assert.equal(result.matched, true);
  assert.equal(result.madoisoat, 'PTTPS000001');
  assert.equal(result.loai_phieu, 'PTTPS');
  assert.equal(result.trang_thai, 'DA_THANH_TOAN');
  assert.equal(captured.gdsp.length, 1);
  assert.equal(captured.gdsp[0].gdsp_madoisoat, 'PTTPS000001');
  assert.equal(captured.gdsp[0].gdsp_sotien, '200000.00');
  assert.equal(captured.gdsp[0].gdsp_loaigiaodich, 'IN');
  assert.deepEqual(captured.lockFee, [['PTTPS000001', true]]);
  assert.deepEqual(captured.paidFee, [['PTTPS000001', true]]);
  assert.equal(captured.paidSubsidy.length, 0);
  assert.deepEqual(captured.notify.map((n) => n[0]), ['kdl', 'san']);
  assert.equal(captured.notify[0][1].kdl_ma, KDL);
  assert.match(captured.notify[0][1].noidung, /PTTPS000001/);
  assert.equal(captured.notify[1][1].stmdtdl_ma, SAN);
  assert.equal(captured.result.at(-1)[2], true);
  assert.match(captured.result.at(-1)[3], /Gói 5C/);
});

test('5C.8 Webhook PTTG khớp: xác nhận SePay, bật trangthai, báo KDL & Sàn', async () => {
  const captured = newCaptured();
  captured.owner = KDL_OWNER;
  const body = webhookPayload({
    id: 'SEPAY-5C-2', accountNumber: '1903888999001', code: 'PTTG000001',
    content: 'San tra tro gia PTTG000001', transferAmount: '30000.50',
  });
  const result = await withPatches(webhookMocks(captured), () =>
    sepayService.handle('tok-kdl', 'Apikey s3cret', body));
  assert.equal(result.matched, true);
  assert.equal(result.madoisoat, 'PTTG000001');
  assert.equal(result.loai_phieu, 'PTTG');
  assert.equal(result.trang_thai, 'DA_THANH_TOAN');
  assert.deepEqual(captured.lockSubsidy, [['PTTG000001', true]]);
  assert.deepEqual(captured.paidSubsidy, [['PTTG000001', true]]);
  assert.equal(captured.paidFee.length, 0);
  assert.deepEqual(captured.notify.map((n) => n[0]), ['kdl', 'san']);
  assert.match(captured.notify[0][1].noidung, /PTTG000001/);
  assert.equal(captured.gdsp[0].gdsp_madoisoat, 'PTTG000001');
});

test('5C.9 Webhook PTTPS/PTTG không khớp: giữ thông điệp "Gói 5C", không chốt phiếu, không bắn thông báo', async () => {
  const basePayload = { code: 'PTTPS000001', content: 'thanh toan PTTPS000001', accountNumber: '0123456789999' };
  const cases = [
    ['PTTPS thuộc tài khoản KDL', {
      owner: KDL_OWNER, payload: webhookPayload(basePayload),
    }, /tài khoản KDL/],
    ['PTTG thuộc tài khoản Sàn', {
      owner: SAN_OWNER,
      payload: webhookPayload({
        code: 'PTTG000001', content: 'tra tro gia PTTG000001', accountNumber: '0123456789999',
      }),
    }, /tài khoản Sàn/],
    ['sai số tài khoản', {
      payload: webhookPayload({ ...basePayload, accountNumber: '999999' }),
    }, /Sai số tài khoản/],
    ['không tìm thấy PTTPS', {
      noFeeTicket: true, payload: webhookPayload(basePayload),
    }, /Không tìm thấy phiếu tất toán phí sàn/],
    ['không tìm thấy PTTG', {
      owner: KDL_OWNER, noSubsidyTicket: true,
      payload: webhookPayload({
        code: 'PTTG000001', content: 'tra tro gia PTTG000001', accountNumber: '1903888999001',
      }),
    }, /Không tìm thấy phiếu trợ giá/],
    ['PTTPS khác tài khoản nhận tiền của phiếu', {
      feeTicket: feeLock({ stmdtdl_ma: 'SAN000002' }), payload: webhookPayload(basePayload),
    }, /không thuộc tài khoản nhận webhook/],
    ['PTTG khác KDL của phiếu', {
      owner: KDL_OWNER,
      subsidyTicket: subsidyLock({ kdl_ma: KDL2 }),
      payload: webhookPayload({
        code: 'PTTG000001', content: 'tra tro gia PTTG000001', accountNumber: '1903888999001',
      }),
    }, /không thuộc tài khoản nhận webhook/],
    ['PTTPS lệch số tài khoản đã lưu trên phiếu', {
      feeTicket: feeLock({ ttnt_stmdtdl_sotaikhoan: '0123456780000' }), payload: webhookPayload(basePayload),
    }, /không khớp tài khoản nhận tiền đã lưu trên phiếu/],
    ['PTTG lệch ngân hàng đã lưu trên phiếu', {
      owner: KDL_OWNER,
      subsidyTicket: subsidyLock({ nhg_ma: 'NHG000009' }),
      payload: webhookPayload({
        code: 'PTTG000001', content: 'tra tro gia PTTG000001', accountNumber: '1903888999001',
      }),
    }, /không khớp tài khoản nhận tiền đã lưu trên phiếu/],
    ['PTTPS đã thanh toán', {
      feeTicket: feeLock({ trangthai: true }), payload: webhookPayload(basePayload),
    }, /đã được thanh toán trước đó/],
    ['PTTG chuyển thiếu tiền', {
      owner: KDL_OWNER,
      payload: webhookPayload({
        code: 'PTTG000001', content: 'tra tro gia PTTG000001',
        accountNumber: '1903888999001', transferAmount: '10000',
      }),
    }, /thiếu/],
  ];

  for (const [label, over, messageRe] of cases) {
    const captured = newCaptured();
    const result = await withPatches(webhookMocks(captured, over), () =>
      sepayService.handle('tok', 'Apikey s3cret', over.payload));
    assert.equal(result.matched, false, label);
    assert.match(result.message, /Gói 5C/, label);
    assert.match(result.message, messageRe, label);
    assert.equal(captured.gdsp.length, 1, `${label}: vẫn phải lưu log giao dịch`);
    assert.equal(captured.paidFee.length, 0, label);
    assert.equal(captured.paidSubsidy.length, 0, label);
    assert.equal(captured.notify.length, 0, label);
    assert.equal(captured.result.at(-1)[2], false, label);
  }
});

test('5C.10 Webhook PTTPS/PTTG: bỏ qua tiền ra, idempotency theo gdsp_sepay_id', async () => {
  const out = newCaptured();
  const outResult = await withPatches(webhookMocks(out), () =>
    sepayService.handle('tok', 'Apikey s3cret', webhookPayload({ transferType: 'OUT' })));
  assert.equal(outResult.matched, false);
  assert.match(outResult.message, /\(OUT\)/);
  assert.equal(out.lockFee.length, 0);
  assert.equal(out.paidFee.length, 0);

  const dup = newCaptured();
  const dupResult = await withPatches(webhookMocks(dup, { dup: true }), () =>
    sepayService.handle('tok', 'Apikey s3cret', webhookPayload()));
  assert.deepEqual(dupResult, { duplicated: true, matched: false, madoisoat: 'PTTPS000001' });
  assert.equal(dup.gdsp.length, 1);
  assert.equal(dup.lockFee.length, 0);
  assert.equal(dup.paidFee.length, 0);
  assert.equal(dup.result.length, 0);
});

test('5C.11 Giả lập SePay (dev) cho PTTPS/PTTG: dùng đúng tài khoản đã lưu trên phiếu, chặn production', async () => {
  const feeCap = newCaptured();
  const feePatches = webhookMocks(feeCap).concat([
    [ticketModel, 'findFeeTicket', async () => feeTicketRow()],
    [ticketModel, 'findFeeTicketPayee', async () => SAN_PAYEE],
    [ticketModel, 'findDefaultSanPayee', async () => { throw new Error('Không được dùng tài khoản mặc định hiện tại'); }],
  ]);
  const feeRes = await withPatches(feePatches, () => sepayService.simulateFeeTicket('PTTPS000001'));
  assert.equal(feeRes.matched, true);
  assert.equal(feeCap.gdsp[0].gdsp_sepay_id, 'DEV-PTTPS000001');
  assert.equal(feeCap.gdsp[0].gdsp_madoisoat, 'PTTPS000001');
  assert.equal(feeCap.gdsp[0].gdsp_sotien, '150000.30');
  assert.equal(feeCap.gdsp[0].gdsp_sotaikhoan, '0123456789999');
  assert.deepEqual(feeCap.paidFee, [['PTTPS000001', true]]);

  const subCap = newCaptured();
  const subPatches = webhookMocks(subCap).concat([
    [ticketModel, 'findSubsidyTicket', async () => subsidyTicketRow()],
    [ticketModel, 'findSubsidyTicketPayee', async () => KDL_PAYEE],
    [ticketModel, 'findDefaultKdlPayee', async () => { throw new Error('Không được dùng tài khoản mặc định hiện tại'); }],
  ]);
  const subRes = await withPatches(subPatches, () => sepayService.simulateSubsidyTicket('PTTG000001'));
  assert.equal(subRes.matched, true);
  assert.equal(subCap.gdsp[0].gdsp_sepay_id, 'DEV-PTTG000001');
  assert.equal(subCap.gdsp[0].gdsp_sotien, '30000.50');
  assert.equal(subCap.gdsp[0].gdsp_sotaikhoan, '1903888999001');
  assert.deepEqual(subCap.paidSubsidy, [['PTTG000001', true]]);

  const missing = newCaptured();
  await withPatches([
    [ticketModel, 'findFeeTicket', async () => null],
  ], async () => {
    await assert.rejects(
      () => sepayService.simulateFeeTicket('PTTPS999999'),
      (err) => err.status === 404
    );
  });
  assert.equal(missing.paidFee.length, 0);

  await withPatches([
    [ticketModel, 'findSubsidyTicket', async () => subsidyTicketRow()],
    [ticketModel, 'findSubsidyTicketPayee', async () => ({ ...KDL_PAYEE, secret: null })],
  ], async () => {
    await assert.rejects(
      () => sepayService.simulateSubsidyTicket('PTTG000001'),
      (err) => err.status === 422
    );
  });

  const conflict = newCaptured();
  await withPatches(
    webhookMocks(conflict, { feeTicket: feeLock({ trangthai: true }) }).concat([
      [ticketModel, 'findFeeTicket', async () => feeTicketRow()],
      [ticketModel, 'findFeeTicketPayee', async () => SAN_PAYEE],
    ]),
    async () => {
      await assert.rejects(
        () => sepayService.simulateFeeTicket('PTTPS000001'),
        (err) => err.status === 409 && /đã được thanh toán trước đó/.test(err.message)
      );
    }
  );
  assert.equal(conflict.paidFee.length, 0);

  await withPatches([[env, 'NODE_ENV', 'production']], async () => {
    await assert.rejects(
      () => sepayService.simulateFeeTicket('PTTPS000001'),
      (err) => err.status === 403
    );
    await assert.rejects(
      () => settlementWebhook.simulateSettlement('PTTG', 'PTTG000001', async () => ({})),
      (err) => err.status === 403
    );
  });
  await withPatches([[env, 'NODE_ENV', 'test']], async () => {
    await assert.rejects(
      () => settlementWebhook.simulateSettlement('XXX', 'X000001', async () => ({})),
      (err) => err.status === 422
    );
  });
});

test('5C.12 Bất biến SQL: điều kiện gom đơn, khóa FOR UPDATE và mã PTTPS/PTTG', async () => {
  const queries = [];
  const capClient = {
    query: async (sql, params) => { queries.push({ sql, params }); return { rows: [], rowCount: 0 }; },
  };
  await settlementModel.listEligibleFeeRows(KDL, capClient);
  const { sql: feeSql, params: feeParams } = queries.at(-1);
  assert.deepEqual(feeParams, [KDL]);
  assert.match(feeSql, /pttps_ma IS NULL/);
  assert.match(feeSql, /hdtkdl_tongtienchieckhaudv \+ s\.hdtkdl_tongtienchieckhaudtq\) > 0/);
  assert.match(feeSql, /HOAN_THANH/);
  assert.match(feeSql, /DA_HUY/);
  assert.match(feeSql, /hdtkdl_tongtienphuphi - s\.hdtkdl_tienkdlthucnhan\) > 0/);
  assert.match(feeSql, /ycxlsc_kdl_trangthaixuly = FALSE/);
  assert.match(feeSql, /chitiettrangthai_hdkdl_theokdl/);
  assert.match(feeSql, /ORDER BY c\.cttt_hdkdl_kdl_thoidiem DESC LIMIT 1/);

  await settlementModel.listEligibleSubsidyRows(KDL, capClient);
  const { sql: subsidySql, params: subsidyParams } = queries.at(-1);
  assert.deepEqual(subsidyParams, [KDL]);
  assert.match(subsidySql, /pttg_ma IS NULL/);
  assert.match(subsidySql, /hdtkdl_tongtiengiamsan > 0/);
  assert.match(subsidySql, /HOAN_THANH/);
  assert.match(subsidySql, /ORDER BY c\.cttt_hdkdl_kdl_thoidiem DESC LIMIT 1/);
  assert.ok(!subsidySql.includes('DA_HUY'));

  assert.match(settlementModel.lockSubs.toString(), /FOR UPDATE/);
  assert.match(ticketModel.lockFeeTicket.toString(), /FOR UPDATE/);
  assert.match(ticketModel.lockFeeTicket.toString(), /ttnt_stmdtdl_sotaikhoan/);
  assert.match(ticketModel.lockSubsidyTicket.toString(), /FOR UPDATE/);
  assert.match(ticketModel.lockSubsidyTicket.toString(), /ttnt_kdl_sotaikhoan/);
  assert.match(ticketModel.findDefaultKdlPayee.toString(), /ttnt_kdl_webhook_secret IS NOT NULL/);
  assert.match(settlementWebhook.handleMatched.toString(), /ttnt_stmdtdl_sotaikhoan/);
  assert.match(settlementModel.markFeePaid.toString(), /pttps_trangthai = TRUE/);
  assert.match(settlementModel.markFeePaid.toString(), /pttps_thoidiemthanhtoan = NOW\(\)/);
  assert.match(settlementModel.markSubsidyPaid.toString(), /pttg_trangthai = TRUE/);
  assert.match(settlementModel.markSubsidyPaid.toString(), /pttg_thoidiemthanhtoan = NOW\(\)/);

  assert.equal(sepayService.processIncoming.toString().includes('settlementWebhook.isSettlementCode'), true);
  assert.equal(settlementWebhook.isSettlementCode('PTTPS000001'), true);
  assert.equal(settlementWebhook.isSettlementCode('PTTG000001'), true);
  assert.equal(settlementWebhook.isSettlementCode('PTTPS000001abc'), false);
  assert.equal(settlementWebhook.isSettlementCode('HDKDL000001'), false);
});

test('5C.13 HTTP: phân quyền KDL/Sàn, validate 422, token hỏng 404, giả lập SePay dev', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: KDL }, env.JWT_SECRET);
  const sanToken = jwt.sign({ role: 'SAN', stmdtdl_ma: SAN }, env.JWT_SECRET);
  const headers = (value) => ({ Authorization: `Bearer ${value}`, 'Content-Type': 'application/json' });
  const captured = newCaptured();
  const patches = serviceMocks(captured).concat([
    [ticketModel, 'lockFeeTicket', async () => null],
    [sepayService, 'simulateFeeTicket', async (ma) => ({ matched: true, madoisoat: ma })],
    [sepayService, 'simulateSubsidyTicket', async (ma) => ({ matched: true, madoisoat: ma })],
  ]);

  try {
    await withPatches(patches, async () => {
      assert.equal((await fetch(`${base}/kdl/tat-toan-phi-san`)).status, 401);
      assert.equal((await fetch(`${base}/kdl/tat-toan-phi-san`, { headers: headers(khToken) })).status, 403);
      assert.equal((await fetch(`${base}/kdl/tat-toan-phi-san`, { headers: headers(sanToken) })).status, 403);

      const kdlOverview = await fetch(`${base}/kdl/tat-toan-phi-san?trangthai=chua`, { headers: headers(kdlToken) });
      assert.equal(kdlOverview.status, 200);
      const kdlBody = await kdlOverview.json();
      assert.equal(kdlBody.data.cho_thanh_toan.length, 1);
      assert.equal(kdlBody.data.cho_tra_tro_gia.length, 1);
      assert.equal(kdlBody.data.phieu[0].pttps_ma, 'PTTPS000001');

      const emptyFee = await fetch(`${base}/kdl/tat-toan-phi-san`, {
        method: 'POST', headers: headers(kdlToken), body: JSON.stringify({}),
      });
      assert.equal(emptyFee.status, 422);

      const badFeeToken = await fetch(`${base}/kdl/tat-toan-phi-san`, {
        method: 'POST', headers: headers(kdlToken), body: JSON.stringify({ hd_tokens: ['token-hong'] }),
      });
      assert.equal(badFeeToken.status, 404);

      const cancelMissing = await fetch(`${base}/kdl/tat-toan-phi-san/PTTPS999999`, {
        method: 'DELETE', headers: headers(kdlToken),
      });
      assert.equal(cancelMissing.status, 404);

      assert.equal((await fetch(`${base}/san/tro-gia-kdl`)).status, 401);
      assert.equal((await fetch(`${base}/san/tro-gia-kdl`, { headers: headers(kdlToken) })).status, 403);
      const sanOverview = await fetch(`${base}/san/tro-gia-kdl`, { headers: headers(sanToken) });
      assert.equal(sanOverview.status, 200);
      const sanBody = await sanOverview.json();
      assert.equal(sanBody.data.kdl_options.length, 1);
      assert.equal(sanBody.data.phieu[0].pttg_ma, 'PTTG000001');

      const badSubsidy = await fetch(`${base}/san/tro-gia-kdl`, {
        method: 'POST', headers: headers(sanToken), body: JSON.stringify({ hd_tokens: [] }),
      });
      assert.equal(badSubsidy.status, 422);

      const badKdlToken = await fetch(`${base}/san/tro-gia-kdl`, {
        method: 'POST', headers: headers(sanToken),
        body: JSON.stringify({ kdl_token: 'token-hong', hd_tokens: ['x'] }),
      });
      assert.equal(badKdlToken.status, 404);

      const simFee = await fetch(`${base}/kdl/tat-toan-phi-san/PTTPS000001/gia-lap-sepay`, {
        method: 'POST', headers: headers(kdlToken),
      });
      assert.equal(simFee.status, 200);
      assert.equal((await simFee.json()).data.matched, true);

      const simSub = await fetch(`${base}/san/tro-gia-kdl/PTTG000001/gia-lap-sepay`, {
        method: 'POST', headers: headers(sanToken),
      });
      assert.equal(simSub.status, 200);
      assert.equal((await simSub.json()).data.madoisoat, 'PTTG000001');
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
