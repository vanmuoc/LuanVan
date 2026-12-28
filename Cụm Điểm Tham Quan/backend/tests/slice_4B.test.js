process.env.NODE_ENV = 'test';

/**
 * Gói 4B — Engine Đặt đơn Đa KDL chống Oversell/Deadlock, Áp Voucher Kép, Hóa đơn 0đ
 * ([KH-11], [KH-13]). Mock tầng model để kiểm tra nghiệp vụ, test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const lockModel = require('../src/models/kh/checkoutLockModel');
const voucherModel = require('../src/models/kh/checkoutVoucherModel');
const readModel = require('../src/models/kh/khOrderReadModel');
const ticketModel = require('../src/models/kh/khTicketReadModel');
const refundModel = require('../src/models/common/refundModel');
const incidentModel = require('../src/models/common/incidentModel');
const orderModel = require('../src/models/kh/hoaDonKhModel');
const ticketIssue = require('../src/services/kh/ticketIssueHelper');
const previewService = require('../src/services/kh/khPreviewService');
const checkoutService = require('../src/services/kh/khCheckoutService');
const queryService = require('../src/services/kh/khOrderQueryService');
const { computeOrder } = require('../src/services/kh/orderPricingHelper');
const { encodeEntitySlug, decodeEntitySlug } = require('../src/shared/utils/slugToken');

const KH_ID = 'KH000001';
const LT_ID = 'LT000009';
const LT = {
  lt_ma: LT_ID,
  lt_ten: 'Chuyến miền Tây',
  lt_ngaybatdau: '2026-02-01',
  lt_ngayketthuc: '2026-02-02',
  lt_dadat: false,
  kh_ma: KH_ID,
};

function lineDv(overrides = {}) {
  return {
    loai: 'dich-vu', ma: 'DVKDL000001', dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGP000001',
    ten: 'Tour chèo xuồng', kdl_ma: 'KDL000001', kdl_ten: 'Làng Du lịch Mỹ Khánh',
    ndv_ma: 'NDV000001', dtv_ten: 'Người lớn', kgpvkdl_ten: 'Ca sáng',
    kgpvkdl_batdau: '07:00:00', kgpvkdl_ketthuc: '11:00:00',
    ngay: '2026-02-01', gio: '09:00', soluong: '2', gia: '100000.00', pcks_phantram: '10.00',
    thoidiem: '2026-02-01T02:00:00.000Z',
    ...overrides,
  };
}

function lineDtq(overrides = {}) {
  return {
    loai: 'diem-tham-quan', ma: 'DTQ000001', dtv_ma: 'DTV000002', kgpvkdl_ma: 'KGP000002',
    ten: 'Cầu Cần Thơ', kdl_ma: 'KDL000002', kdl_ten: 'KDL Cần Thơ',
    ndv_ma: 'NDV000002', dtv_ten: 'Người lớn', kgpvkdl_ten: 'Ca chiều',
    kgpvkdl_batdau: '12:00:00', kgpvkdl_ketthuc: '17:00:00',
    ngay: '2026-02-02', gio: '12:00', soluong: '1', gia: '50000.00', pcks_phantram: '0.00',
    thoidiem: '2026-02-02T05:00:00.000Z',
    ...overrides,
  };
}

function pricedRows(rows) {
  return rows.map((row) => {
    const net = BigInt(Math.round(Number(row.gia) * 100));
    const feePct = BigInt(Math.round(Number(row.pcks_phantram) * 100));
    const feeVnd = (net * feePct + 500000n) / 1000000n;
    const feeCents = feeVnd * 100n;
    const customer = net + feeCents;
    const qty = BigInt(row.soluong);
    return {
      ...row,
      dongia: customer,
      thanhtienCents: customer * qty,
      chieckhauCents: feeCents * qty,
    };
  });
}

function fakeClient(captured) {
  const codeSeq = new Map();
  return {
    query: async (sql, params) => {
      if (captured) captured.push({ sql, params });
      const codeQuery = /AS max_num FROM ([a-z_]+)/.exec(sql);
      if (codeQuery) {
        const table = codeQuery[1];
        const next = codeSeq.get(table) || 0;
        codeSeq.set(table, next + 1);
        return { rows: [{ max_num: String(next) }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    },
    release: () => {},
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

test('4B.1 Giá đơn: KDL giảm = MIN(G, %G, giảm tối đa); Sàn phân bổ tuần tự, KDL cuối nhận phần dư (không lệch 1 xu)', () => {
  const priced = pricedRows([lineDv(), lineDtq()]);
  const computed = computeOrder(priced, {
    sanPercent: '5.00',
    kdlVouchers: { KDL000001: { phantram: '10.00', max: null } },
  });
  assert.equal(computed.gTotal, 27000000n);
  const [sub1, sub2] = computed.suborders;
  assert.equal(sub1.kdl_ma, 'KDL000001');
  assert.equal(sub1.giamKdl, 2200000n);
  assert.equal(sub1.giamSan, 1100000n);
  assert.equal(sub1.thanhToan, 18700000n);
  assert.equal(sub1.kdlThucNhan, 17800000n);
  assert.equal(sub2.giamKdl, 0n);
  assert.equal(sub2.giamSan, 250000n);
  assert.equal(sub2.thanhToan, 4750000n);
  assert.equal(computed.totals.thanhToan, 23450000n);
});

test('4B.2 Giá đơn: giảm tối đa chặn trần, không âm khi voucher vượt giá trị KDL', () => {
  const priced = pricedRows([lineDv()]);
  const capped = computeOrder(priced, { kdlVouchers: { KDL000001: { phantram: '50.00', max: '30000' } } });
  assert.equal(capped.suborders[0].giamKdl, 3000000n);
  const full = computeOrder(priced, { kdlVouchers: { KDL000001: { phantram: '100.00', max: null } } });
  assert.equal(full.suborders[0].giamKdl, 22000000n);
  assert.equal(full.suborders[0].thanhToan, 0n);
  assert.equal(full.totals.thanhToan, 0n);
});

const SAN_ROW = {
  mgg_san_ma: 'MGG_SAN000001', mgg_san_ten: 'Mã Sàn 5%', mgg_san_mota: null,
  mgg_san_phantramgiam: '5.00', mgg_san_giatridontoithieu: '0.00',
  mgg_san_trangthai: true, mgg_san_soluongconlai: 10,
  mgg_san_thoidiembatdau: new Date('2026-01-01T00:00:00Z'),
  mgg_san_thoidiemketthuc: new Date('2027-01-01T00:00:00Z'),
};

const KDL_ROW = {
  mgg_kdl_ma: 'MGG_KDL000001', mgg_kdl_ten: 'Mã KDL 10%', mgg_kdl_phantram: '10.00',
  mgg_kdl_sotiengiamtoidamoilan: null, kdl_ma: 'KDL000001',
  mgg_kdl_trangthai: true, mgg_kdl_soluongconlai: 5,
  mgg_kdl_thoigianbatdau: new Date('2026-01-01T00:00:00Z'),
  mgg_kdl_thoigianketthuc: new Date('2027-01-01T00:00:00Z'),
};

test('4B.3 Xem trước: server tính bảng tiền, trả voucher khả dụng và lựa chọn đang áp', async () => {
  const kdlToken = encodeEntitySlug(KDL_ROW.mgg_kdl_ten, KDL_ROW.mgg_kdl_ma);
  const sanToken = encodeEntitySlug(SAN_ROW.mgg_san_ten, SAN_ROW.mgg_san_ma);
  const kdlSlug = encodeEntitySlug(LT.lt_ten, 'KDL000001');
  const data = await withPatches(
    [
      [lockModel, 'findItinerary', async () => ({ ...LT })],
      [readModel, 'loadOrderLines', async () => [lineDv(), lineDtq()]],
      [voucherModel, 'listSanVouchers', async () => [SAN_ROW]],
      [voucherModel, 'listKdlVouchers', async () => [KDL_ROW]],
    ],
    () => previewService.preview(KH_ID, {
      lt_token: encodeEntitySlug(LT.lt_ten, LT_ID),
      mgg_san_token: sanToken,
      mgg_kdl_tokens: [{ kdl_slug: kdlSlug, mgg_token: kdlToken }],
    })
  );
  assert.deepEqual(data.totals, {
    tong_dich_vu: '220000.00',
    tong_diem_tham_quan: '50000.00',
    giam_kdl: '22000.00',
    giam_san: '13500.00',
    thanh_toan: '234500.00',
  });
  assert.equal(data.vouchers.san.length, 1);
  assert.equal(data.vouchers.kdl.length, 2);
  assert.equal(data.vouchers.kdl[0].options.length, 1);
  assert.equal(decodeEntitySlug(data.vouchers.kdl[0].options[0].token), KDL_ROW.mgg_kdl_ma);
  assert.equal(decodeEntitySlug(data.da_chon.mgg_san_token), SAN_ROW.mgg_san_ma);
  const kdlEntries = Object.entries(data.da_chon.mgg_kdl);
  assert.equal(kdlEntries.length, 2);
  const picked = kdlEntries.find(([slug]) => decodeEntitySlug(slug) === 'KDL000001');
  assert.equal(decodeEntitySlug(picked[1]), KDL_ROW.mgg_kdl_ma);
  assert.equal(kdlEntries.find(([slug]) => decodeEntitySlug(slug) === 'KDL000002')[1], null);
  assert.equal(decodeEntitySlug(data.suborders[0].items[0].kdl_slug), 'KDL000001');
  assert.equal(data.lt.lt_ma, undefined);
  assert.equal(decodeEntitySlug(data.lt.lt_token), LT_ID);
});

test('4B.4 Xem trước: voucher hết hiệu lực / chưa đủ giá trị tối thiểu / khác KDL đều bị chặn 422', async () => {
  const cases = [
    ['sàn không đủ giá trị tối thiểu', [[voucherModel, 'listSanVouchers', async () => []]],
      { mgg_san_token: encodeEntitySlug(SAN_ROW.mgg_san_ten, SAN_ROW.mgg_san_ma) }],
    ['KDL không có trong giỏ', [[voucherModel, 'listKdlVouchers', async () => []]],
      { mgg_kdl_tokens: [{ kdl_slug: encodeEntitySlug('KDL khác', 'KDL000002'), mgg_token: encodeEntitySlug(KDL_ROW.mgg_kdl_ten, KDL_ROW.mgg_kdl_ma) }] }],
    ['token hỏng', [], { mgg_san_token: 'rac~abc' }],
  ];
  for (const [label, patches, extra] of cases) {
    await withPatches(
      [
        [lockModel, 'findItinerary', async () => ({ ...LT })],
        [readModel, 'loadOrderLines', async () => [lineDv(), lineDtq()]],
        [voucherModel, 'listSanVouchers', async () => [SAN_ROW]],
        [voucherModel, 'listKdlVouchers', async () => [KDL_ROW]],
        ...patches,
      ],
      async () => {
        await assert.rejects(
          () => previewService.preview(KH_ID, { lt_token: encodeEntitySlug(LT.lt_ten, LT_ID), ...extra }),
          (err) => err.status === 422 && err.code === 'VALIDATION_ERROR',
          label
        );
      }
    );
  }
});

function checkoutMocks(captured, rows = [lineDv(), lineDtq()]) {
  return [
    [lockModel, 'findItinerary', async (ltMa, khMa, client, forUpdate) => {
      captured.lockLt.push([ltMa, Boolean(client), Boolean(forUpdate)]);
      return { ...LT };
    }],
    [lockModel, 'hasPendingOrder', async () => false],
    [lockModel, 'missingPayeeKdls', async () => []],
    [readModel, 'loadOrderLines', async () => rows],
    [lockModel, 'lockDvStock', async (key) => {
      captured.stock.push(['dv', key.dvkdl_ma, key.ngay, key.need]);
      return { dvkdlton_soluongton: 10 };
    }],
    [lockModel, 'lockDtqStock', async (key) => {
      captured.stock.push(['dtq', key.dtq_ma, key.ngay, key.need]);
      return { dtqton_soluongton: 10 };
    }],
    [lockModel, 'updateDichVuSnapshot', async (line) => captured.snapshot.push(['dv', line.thanhtien, line.chieckhau])],
    [lockModel, 'updateDtqSnapshot', async (line) => captured.snapshot.push(['dtq', line.thanhtien, line.chieckhau])],
    [voucherModel, 'lockVoucherKdl', async () => ({ ...KDL_ROW })],
    [voucherModel, 'lockVoucherSan', async () => ({ ...SAN_ROW })],
    [orderModel, 'insertParent', async (data) => captured.parent.push(data)],
    [orderModel, 'insertSub', async (data) => captured.subs.push(data)],
    [orderModel, 'insertParentStatus', async (hdMa, ttd, thoidiem, ghichu) => captured.parentStatus.push([ttd, ghichu])],
    [orderModel, 'insertSubStatus', async (hdMa, kdlMa, ttd) => captured.subStatus.push([kdlMa, ttd])],
    [lockModel, 'decrementDvStock', async (key, qty) => captured.stockMoves.push(['dv', key.dvkdl_ma, qty])],
    [lockModel, 'decrementDtqStock', async (key, qty) => captured.stockMoves.push(['dtq', key.dtq_ma, qty])],
    [lockModel, 'incrementDvPurchase', async (ma, qty) => captured.purchase.push(['dv', ma, qty])],
    [lockModel, 'incrementDtqPurchase', async (ma, qty) => captured.purchase.push(['dtq', ma, qty])],
    [voucherModel, 'decrementVoucherKdl', async (ma) => captured.voucherMoves.push(['kdl', ma])],
    [voucherModel, 'decrementVoucherSan', async (ma) => captured.voucherMoves.push(['san', ma])],
    [lockModel, 'markItineraryOrdered', async (ltMa) => captured.marked.push(ltMa)],
    [ticketIssue, 'issueTicketsForSubOrder', async (hdMa, kdlMa) => captured.tickets.push([hdMa, kdlMa])],
    [db, 'connect', async () => fakeClient(captured.sql)],
  ];
}

function newCaptured() {
  return {
    lockLt: [], stock: [], stockMoves: [], purchase: [], snapshot: [], parent: [], subs: [],
    parentStatus: [], subStatus: [], voucherMoves: [], marked: [], tickets: [], sql: [],
  };
}

test('4B.5 Đặt đơn có tiền: khóa lịch trình FOR UPDATE, đúng thứ tự khóa tồn, ghi đủ hóa đơn cha/con + mã đối soát', async () => {
  const captured = newCaptured();
  const result = await withPatches(checkoutMocks(captured), () => checkoutService.checkout(KH_ID, {
    lt_token: encodeEntitySlug(LT.lt_ten, LT_ID),
    mgg_san_token: encodeEntitySlug(SAN_ROW.mgg_san_ten, SAN_ROW.mgg_san_ma),
    mgg_kdl_tokens: [{ kdl_slug: encodeEntitySlug(LT.lt_ten, 'KDL000001'), mgg_token: encodeEntitySlug(KDL_ROW.mgg_kdl_ten, KDL_ROW.mgg_kdl_ma) }],
    ghichu: 'Đi 2 người',
  }));

  assert.deepEqual(captured.lockLt, [[LT_ID, true, true]]);
  assert.deepEqual(captured.stock, [['dv', 'DVKDL000001', '2026-02-01', 2], ['dtq', 'DTQ000001', '2026-02-02', 1]]);
  assert.equal(captured.parent.length, 1);
  const parent = captured.parent[0];
  assert.equal(parent.hd_kdl_ma, 'HD000001');
  assert.equal(parent.hd_kdl_tongtienthanhtoan, '234500.00');
  assert.equal(parent.hd_kdl_tongtiengiamsan, '13500.00');
  assert.equal(parent.hd_kdl_tongtiengiamkdl, '22000.00');
  assert.equal(parent.mgg_san_ma, 'MGG_SAN000001');
  assert.equal(parent.kh_ma, KH_ID);
  assert.equal(parent.pttt_ma, 'THANH_TOAN_QR');

  assert.equal(captured.subs.length, 2);
  assert.deepEqual(captured.subs.map((s) => [s.kdl_ma, s.hdtkdl_madoisoat, s.hdtkdl_tongtienthanhtoan]), [
    ['KDL000001', 'HDKDL000001', '187000.00'],
    ['KDL000002', 'HDKDL000002', '47500.00'],
  ]);
  assert.equal(captured.subs[0].mgg_kdl_ma, 'MGG_KDL000001');
  assert.equal(captured.subs[0].hdtkdl_tienkdlthucnhan, '178000.00');
  assert.equal(captured.subs[1].hdtkdl_tienkdlthucnhan, '50000.00');

  assert.deepEqual(captured.stockMoves, [['dv', 'DVKDL000001', 2], ['dtq', 'DTQ000001', 1]]);
  assert.deepEqual(captured.purchase, [['dv', 'DVKDL000001', 2], ['dtq', 'DTQ000001', 1]]);
  assert.deepEqual(captured.voucherMoves, [['kdl', 'MGG_KDL000001'], ['san', 'MGG_SAN000001']]);
  assert.deepEqual(captured.marked, [LT_ID]);
  assert.deepEqual(captured.parentStatus, [['CHO_THANH_TOAN', null]]);
  assert.deepEqual(captured.subStatus, [['KDL000001', 'CHO_THANH_TOAN'], ['KDL000002', 'CHO_THANH_TOAN']]);
  assert.deepEqual(captured.tickets, []);
  assert.equal(result.trang_thai, 'CHO_THANH_TOAN');
  assert.equal(result.tong_tien, '234500.00');
  assert.equal(decodeEntitySlug(result.hd_token), 'HD000001');
});

test('4B.6 Đơn 0đ: tự chuyển DA_THANH_TOAN (cha + con) và phát hành vé ngay trong cùng transaction', async () => {
  const captured = newCaptured();
  const rows = [lineDv({ gia: '0.00', pcks_phantram: '0.00' })];
  const result = await withPatches(checkoutMocks(captured, rows), () => checkoutService.checkout(KH_ID, {
    lt_token: encodeEntitySlug(LT.lt_ten, LT_ID),
  }));
  assert.equal(captured.parent[0].hd_kdl_tongtienthanhtoan, '0.00');
  assert.deepEqual(captured.subStatus, [['KDL000001', 'CHO_THANH_TOAN'], ['KDL000001', 'DA_THANH_TOAN']]);
  assert.deepEqual(captured.parentStatus, [['CHO_THANH_TOAN', null], ['DA_THANH_TOAN', 'Toàn bộ đơn 0đ được thanh toán tự động']]);
  assert.deepEqual(captured.tickets, [['HD000001', 'KDL000001']]);
  assert.equal(result.trang_thai, 'DA_THANH_TOAN');
  assert.equal(result.don_con[0].trang_thai, 'DA_THANH_TOAN');
});

test('4B.7 Đơn 0đ một phần: chỉ KDL 0đ được phát hành vé, đơn tổng vẫn chờ thanh toán', async () => {
  const captured = newCaptured();
  const rows = [lineDv({ gia: '0.00', pcks_phantram: '0.00' }), lineDtq()];
  const result = await withPatches(checkoutMocks(captured, rows), () => checkoutService.checkout(KH_ID, {
    lt_token: encodeEntitySlug(LT.lt_ten, LT_ID),
  }));
  assert.deepEqual(captured.tickets, [['HD000001', 'KDL000001']]);
  assert.deepEqual(captured.parentStatus, [['CHO_THANH_TOAN', null]]);
  assert.deepEqual(captured.subStatus, [
    ['KDL000001', 'CHO_THANH_TOAN'], ['KDL000001', 'DA_THANH_TOAN'], ['KDL000002', 'CHO_THANH_TOAN'],
  ]);
  assert.equal(result.trang_thai, 'CHO_THANH_TOAN');
  assert.deepEqual(result.don_con.map((s) => s.trang_thai), ['DA_THANH_TOAN', 'CHO_THANH_TOAN']);
});

test('4B.8 Chặn đặt đơn: lịch trình đã đặt, đang có đơn treo, thiếu tài khoản SePay', async () => {
  const cases = [
    ['đã đặt', [[lockModel, 'findItinerary', async () => ({ ...LT, lt_dadat: true })]], 409, 'CONFLICT'],
    ['đã có hóa đơn', [[orderModel, 'existsByItinerary', async () => true]], 409, 'CONFLICT'],
    ['đơn treo', [[lockModel, 'hasPendingOrder', async () => true]], 409, 'CONFLICT'],
    ['thiếu payee', [[lockModel, 'missingPayeeKdls', async () => ['KDL000002']]], 422, 'VALIDATION_ERROR'],
  ];
  for (const [label, patches, status, code] of cases) {
    const captured = newCaptured();
    await withPatches([...checkoutMocks(captured), ...patches], async () => {
      await assert.rejects(
        () => checkoutService.checkout(KH_ID, { lt_token: encodeEntitySlug(LT.lt_ten, LT_ID) }),
        (err) => err.status === status && err.code === code,
        label
      );
    });
    assert.equal(captured.parent.length, 0, `${label}: không được ghi hóa đơn`);
  }
});

test('4B.9 Chống oversell: tồn thiếu trả 409 và không ghi hóa đơn/không trừ tồn', async () => {
  const captured = newCaptured();
  await withPatches(
    [...checkoutMocks(captured), [lockModel, 'lockDvStock', async () => ({ dvkdlton_soluongton: 1 })]],
    async () => {
      await assert.rejects(
        () => checkoutService.checkout(KH_ID, { lt_token: encodeEntitySlug(LT.lt_ten, LT_ID) }),
        (err) => err.status === 409 && /Không đủ vé/.test(err.message)
      );
    }
  );
  assert.equal(captured.parent.length, 0);
  assert.deepEqual(captured.stockMoves, []);
  assert.deepEqual(captured.voucherMoves, []);
});

test('4B.10 Chặn voucher: KDL sai KDL, hết hạn, hết lượt và Sàn hết lượt (422, không ghi hóa đơn)', async () => {
  const cases = [
    ['KDL khác', [voucherModel, 'lockVoucherKdl', async () => ({ ...KDL_ROW, kdl_ma: 'KDL000009' })]],
    ['KDL hết hạn', [voucherModel, 'lockVoucherKdl', async () => ({ ...KDL_ROW, mgg_kdl_thoigianketthuc: new Date('2020-01-01T00:00:00Z') })]],
    ['KDL hết lượt', [voucherModel, 'lockVoucherKdl', async () => ({ ...KDL_ROW, mgg_kdl_soluongconlai: 0 })]],
    ['Sàn hết lượt', [voucherModel, 'lockVoucherSan', async () => ({ ...SAN_ROW, mgg_san_soluongconlai: 0 })]],
  ];
  for (const [label, patch] of cases) {
    const captured = newCaptured();
    await withPatches([...checkoutMocks(captured), patch], async () => {
      await assert.rejects(
        () => checkoutService.checkout(KH_ID, {
          lt_token: encodeEntitySlug(LT.lt_ten, LT_ID),
          mgg_san_token: encodeEntitySlug(SAN_ROW.mgg_san_ten, SAN_ROW.mgg_san_ma),
          mgg_kdl_tokens: [{ kdl_slug: encodeEntitySlug(LT.lt_ten, 'KDL000001'), mgg_token: encodeEntitySlug(KDL_ROW.mgg_kdl_ten, KDL_ROW.mgg_kdl_ma) }],
        }),
        (err) => err.status === 422 && err.code === 'VALIDATION_ERROR',
        label
      );
    });
    assert.equal(captured.parent.length, 0, `${label}: không được ghi hóa đơn`);
  }
});

test('4B.11 SQL model: khóa tồn theo đúng thứ tự PK ghép và trừ voucher đúng 1 lượt', async () => {
  const sqls = [];
  await withPatches([[db, 'query', async (sql, params) => {
    sqls.push({ sql, params });
    return { rows: [] };
  }]], async () => {
    await lockModel.lockDvStock({ dvkdl_ma: 'DVKDL000001', dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGP000001', ngay: '2026-02-01' });
    await lockModel.lockDtqStock({ dtq_ma: 'DTQ000001', dtv_ma: 'DTV000002', kgpvkdl_ma: 'KGP000002', ngay: '2026-02-02' });
    await lockModel.decrementDvStock({ dvkdl_ma: 'DVKDL000001', dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGP000001', ngay: '2026-02-01' }, 2);
    await voucherModel.decrementVoucherSan('MGG_SAN000001');
  });
  assert.match(sqls[0].sql, /WHERE dvkdl_ma = \$1 AND dtv_ma = \$2 AND kgpvkdl_ma = \$3 AND dvkdlton_ngay = \$4::date FOR UPDATE/);
  assert.match(sqls[1].sql, /WHERE dtq_ma = \$1 AND dtv_ma = \$2 AND kgpvkdl_ma = \$3 AND dtqton_ngay = \$4::date FOR UPDATE/);
  assert.match(sqls[2].sql, /dvkdlton_soluongton = dvkdlton_soluongton - \$5/);
  assert.deepEqual(sqls[2].params, ['DVKDL000001', 'DTV000001', 'KGP000001', '2026-02-01', 2]);
  assert.match(sqls[3].sql, /mgg_san_soluongconlai = mgg_san_soluongconlai - 1/);
});

test('4B.12 Danh sách đơn: ẩn mã gốc, lọc trạng thái hợp lệ và trả meta phân trang', async () => {
  const rows = [{
    hd_kdl_ma: 'HD000010', hd_kdl_thoidiemlap: new Date('2026-02-03T00:00:00Z'),
    lt_ten: 'Chuyến miền Tây', lt_ngaybatdau: '2026-02-01', lt_ngayketthuc: '2026-02-02',
    hd_kdl_tongtienthanhtoan: '234500.00', trangthai: 'CHO_THANH_TOAN',
    thoidiemtrangthai: new Date('2026-02-03T00:00:00Z'),
  }];
  const seen = [];
  const data = await withPatches(
    [
      [readModel, 'listByCustomer', async (khMa, opts) => {
        seen.push(['list', khMa, opts.status, opts.limit, opts.offset]);
        return rows;
      }],
      [readModel, 'countByCustomer', async (khMa, status) => {
        seen.push(['count', khMa, status]);
        return 1;
      }],
    ],
    () => queryService.list(KH_ID, { page: '1', pageSize: '10', trangthai: 'CHO_THANH_TOAN' })
  );
  assert.deepEqual(seen, [['list', KH_ID, 'CHO_THANH_TOAN', 10, 0], ['count', KH_ID, 'CHO_THANH_TOAN']]);
  assert.equal(data.items.length, 1);
  assert.equal(data.items[0].hd_kdl_ma, undefined);
  assert.equal(decodeEntitySlug(data.items[0].hd_token), 'HD000010');
  assert.deepEqual(data.meta, { page: 1, pageSize: 10, total: 1, totalPages: 1 });

  const invalid = await withPatches(
    [
      [readModel, 'listByCustomer', async () => []],
      [readModel, 'countByCustomer', async () => 0],
    ],
    () => queryService.list(KH_ID, { trangthai: 'TRANG_THAI_BIA' })
  );
  assert.equal(invalid.meta.total, 0);
});

test('4B.13 Chi tiết đơn: chặn đơn của khách khác, gắn vé + tài khoản nhận tiền theo từng KDL', async () => {
  await withPatches([[readModel, 'findOwnedOrder', async () => null]], async () => {
    await assert.rejects(
      () => queryService.detail(KH_ID, encodeEntitySlug('Đơn khác', 'HD000404')),
      (err) => err.status === 404 && err.code === 'NOT_FOUND'
    );
    await assert.rejects(
      () => queryService.detail(KH_ID, 'token-rac~abc'),
      (err) => err.status === 404
    );
  });

  const order = {
    hd_kdl_ma: 'HD000010', hd_kdl_thoidiemlap: new Date('2026-02-03T00:00:00Z'), hd_kdl_ghichu: null,
    lt_ma: LT_ID, lt_ten: 'Chuyến miền Tây', lt_ngaybatdau: '2026-02-01', lt_ngayketthuc: '2026-02-02',
    hd_kdl_tongtiendichvu: '220000.00', hd_kdl_tongtiendiemthamquan: '50000.00',
    hd_kdl_tongtienchieckhaudv: '20000.00', hd_kdl_tongtienchieckhaudtq: '0.00',
    hd_kdl_tongtienphuphi: '0.00', hd_kdl_tongtiengiamkdl: '22000.00',
    hd_kdl_tongtiengiamsan: '13500.00', hd_kdl_tongtienthanhtoan: '234500.00',
  };
  const data = await withPatches(
    [
      [readModel, 'findOwnedOrder', async () => order],
      [readModel, 'listSubOrders', async () => [{
        kdl_ma: 'KDL000001', kdl_ten: 'Làng Du lịch Mỹ Khánh', hdtkdl_madoisoat: 'HDKDL000001',
        hdtkdl_tongtiendichvu: '220000.00', hdtkdl_tongtiendiemthamquan: '0.00',
        hdtkdl_tongtienchieckhaudv: '20000.00', hdtkdl_tongtienchieckhaudtq: '0.00',
        hdtkdl_tongtiengiamkdl: '22000.00', hdtkdl_tongtiengiamsan: '11000.00',
        hdtkdl_tongtienphuphi: '0.00', hdtkdl_tongtienthanhtoan: '187000.00',
        hdtkdl_tienkdlthucnhan: '198000.00',
      }]],
      [readModel, 'listParentStatuses', async () => [
        { ttd_ma: 'CHO_THANH_TOAN', thoidiem: new Date('2026-02-03T01:00:00Z'), ghichu: null },
      ]],
      [readModel, 'listSubStatuses', async () => [
        { kdl_ma: 'KDL000001', ttd_ma: 'CHO_THANH_TOAN', thoidiem: new Date('2026-02-03T01:00:00Z'), ghichu: null },
      ]],
      [readModel, 'loadOrderLines', async () => [{
        ...lineDv(), snapshot_dongia: '110000.00', snapshot_thanhtien: '220000.00',
      }]],
      [ticketModel, 'listOrderTickets', async () => []],
      [refundModel, 'listForOrder', async () => []],
      [incidentModel, 'listForOrder', async () => []],
      [readModel, 'listBankInfos', async () => [{
        kdl_ma: 'KDL000001', hdtkdl_madoisoat: 'HDKDL000001', ttnt_kdl_sotaikhoan: '0123456789',
        ttnt_kdl_tenchutaikhoan: 'CONG TY MY KHANH', nhg_ten: 'Vietcombank', nhg_bin: '970436',
      }]],
    ],
    () => queryService.detail(KH_ID, encodeEntitySlug(order.lt_ten, 'HD000010'))
  );
  assert.equal(data.hd_token.startsWith('chuyen-mien-tay~'), true);
  assert.equal(data.trang_thai, 'CHO_THANH_TOAN');
  assert.equal(data.don_con.length, 1);
  assert.equal(data.don_con[0].ma_doi_soat, 'HDKDL000001');
  assert.equal(data.don_con[0].ngan_hang.bin, '970436');
  assert.equal(data.don_con[0].items.length, 1);
  assert.equal(data.don_con[0].items[0].soluong, 2);
  assert.deepEqual(data.don_con[0].ve, []);
  assert.equal(data.lich_su.length, 1);
});

test('4B.14 HTTP: bắt buộc đăng nhập KH, chặn vai trò khác và truyền đúng kh_ma cho 4 endpoint', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const khToken = jwt.sign({ role: 'KH', kh_ma: KH_ID }, env.JWT_SECRET);
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000001' }, env.JWT_SECRET);
  const calls = [];
  try {
    await withPatches(
      [
        [previewService, 'preview', async (khMa, body) => {
          calls.push(['preview', khMa, body.lt_token, body.mgg_san_token]);
          return { totals: { thanh_toan: '0.00' } };
        }],
        [checkoutService, 'checkout', async (khMa, body) => {
          calls.push(['checkout', khMa, body.ghichu]);
          return { hd_token: 'hd~x', trang_thai: 'DA_THANH_TOAN' };
        }],
        [queryService, 'list', async (khMa, query) => {
          calls.push(['list', khMa, query.trangthai]);
          return { items: [], meta: { total: 0 } };
        }],
        [queryService, 'detail', async (khMa, hdToken) => {
          calls.push(['detail', khMa, hdToken]);
          return { hd_token: hdToken };
        }],
      ],
      async () => {
        assert.equal((await fetch(`${base}/kh/don-hang`)).status, 401);
        assert.equal(
          (await fetch(`${base}/kh/don-hang`, { headers: { Authorization: `Bearer ${kdlToken}` } })).status,
          403
        );
        const headers = { Authorization: `Bearer ${khToken}`, 'Content-Type': 'application/json' };

        const previewRes = await fetch(`${base}/kh/don-hang/xem-truoc`, {
          method: 'POST', headers, body: JSON.stringify({ lt_token: 'lt~x', mgg_san_token: 'san~x' }),
        });
        assert.equal(previewRes.status, 200);

        const missing = await fetch(`${base}/kh/don-hang/xem-truoc`, {
          method: 'POST', headers, body: JSON.stringify({}),
        });
        assert.equal(missing.status, 422);

        const checkoutRes = await fetch(`${base}/kh/don-hang`, {
          method: 'POST', headers, body: JSON.stringify({ lt_token: 'lt~x', ghichu: 'Đi 2 người' }),
        });
        assert.equal(checkoutRes.status, 201);

        assert.equal((await fetch(`${base}/kh/don-hang?trangthai=DA_HUY`, { headers })).status, 200);
        assert.equal((await fetch(`${base}/kh/don-hang/hd~x`, { headers })).status, 200);
      }
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  assert.deepEqual(calls, [
    ['preview', KH_ID, 'lt~x', 'san~x'],
    ['checkout', KH_ID, 'Đi 2 người'],
    ['list', KH_ID, 'DA_HUY'],
    ['detail', KH_ID, 'hd~x'],
  ]);
});
