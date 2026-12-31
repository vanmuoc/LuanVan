process.env.NODE_ENV = 'test';

/**
 * Gói 5A — Hủy đơn & phí hủy ([KH-14]).
 * Mock tầng model (không đụng DB thật), 1 test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const cancelModel = require('../src/models/kh/khCancelOrderModel');
const writeModel = require('../src/models/kh/khCancelOrderWriteModel');
const hoaDonModel = require('../src/models/kh/hoaDonKhModel');
const payeeModel = require('../src/models/kh/thongTinNhanTienKhModel');
const ltModel = require('../src/models/kh/lichTrinhModel');
const notification = require('../src/shared/services/notificationService');
const cancelService = require('../src/services/kh/khCancelOrderService');
const { encodeEntitySlug, decodeEntitySlug } = require('../src/shared/utils/slugToken');

const HOUR = 3600000;

function fakeClient() {
  return { query: async () => ({ rows: [], rowCount: 0 }), release: () => {} };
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

function paidSub(over = {}) {
  return {
    kdl_ma: 'KDL000001', kdl_ten: 'Làng Du lịch Mỹ Khánh',
    hdtkdl_tongtienthanhtoan: '187000.00', hdtkdl_tongtiendichvu: '120000.00',
    hdtkdl_tongtiendiemthamquan: '100000.00', hdtkdl_tongtienchieckhaudv: '10000.00',
    hdtkdl_tongtienchieckhaudtq: '10000.00', hdtkdl_tienkdlthucnhan: '198000.00',
    mgg_kdl_ma: 'MGGKDL000001', ...over,
  };
}

function pendingSub(over = {}) {
  return {
    kdl_ma: 'KDL000002', kdl_ten: 'Khu Du lịch Sinh thái Cồn Sơn',
    hdtkdl_tongtienthanhtoan: '50000.00', hdtkdl_tongtiendichvu: '50000.00',
    hdtkdl_tongtiendiemthamquan: '0.00', hdtkdl_tongtienchieckhaudv: '5000.00',
    hdtkdl_tongtienchieckhaudtq: '0.00', hdtkdl_tienkdlthucnhan: '45000.00',
    mgg_kdl_ma: 'MGGKDL000002', ...over,
  };
}

function policy(over = {}) {
  return {
    kdl_ma: 'KDL000001', pphd_kdl_ten: 'Hủy trước 3 giờ', pphd_kdl_phantram: '50.00',
    pphd_kdl_thoigiandoi: 3, pphd_kdl_thoigian: new Date('2026-01-01T00:00:00Z'), ...over,
  };
}

function baseState(over = {}) {
  const minAt = over.minAt === undefined ? new Date(Date.now() + 48 * HOUR) : over.minAt;
  const subs = over.subs || [paidSub()];
  const minAtByKdl = over.minAtByKdl === undefined
    ? (minAt ? subs.map((sub) => ({ kdl_ma: sub.kdl_ma, thoidiem: minAt })) : [])
    : over.minAtByKdl;
  return {
    order: {
      hd_kdl_ma: 'HD000001', kh_ma: 'KH000001', lt_ma: 'LT000001', mgg_san_ma: null,
      hd_kdl_thoidiemlap: new Date(Date.now() - 2 * HOUR), ...over.order,
    },
    subs,
    statuses: over.statuses || [
      { kdl_ma: 'KDL000001', trang_thai: 'DA_THANH_TOAN', thoidiem: new Date(Date.now() - HOUR) },
    ],
    parentStatus: over.parentStatus || { trang_thai: 'DA_THANH_TOAN' },
    checkedIn: over.checkedIn ?? 0,
    minAt,
    minAtByKdl,
    policies: over.policies || [policy()],
  };
}

function baseMocks(state, captured, overrides = []) {
  return [
    [cancelModel, 'findOrder', async (hdMa) => (hdMa === state.order.hd_kdl_ma ? state.order : null)],
    [cancelModel, 'getItinerary', async () => ({
      lt_ma: 'LT000001', lt_ten: 'Chuyến miền Tây', lt_mota: 'Đi Cần Thơ',
      lt_ngaybatdau: '2026-12-20', lt_ngayketthuc: '2026-12-22',
    })],
    [cancelModel, 'listSubs', async () => state.subs],
    [cancelModel, 'listSubStatuses', async () => state.statuses],
    [cancelModel, 'getParentStatus', async () => state.parentStatus],
    [cancelModel, 'countCheckedIn', async () => state.checkedIn],
    [cancelModel, 'minScheduleTime', async () => state.minAt],
    [cancelModel, 'minScheduleTimeByKdl', async () => state.minAtByKdl],
    [cancelModel, 'listFeePolicies', async () => state.policies],
    [cancelModel, 'listStockLines', async () => [
      { loai: 'dich-vu', ma: 'DVKDL000001', dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPVKDL000001', ngay: '2026-12-20', soluong: 2 },
      { loai: 'diem-tham-quan', ma: 'DTQ000001', dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPVKDL000001', ngay: '2026-12-21', soluong: 2 },
    ]],
    [cancelModel, 'listOverdueUnpaidOrders', async () => captured.overdue || []],
    [writeModel, 'restoreDvStock', async (...a) => captured.restore.push(['dich-vu', ...a])],
    [writeModel, 'restoreDtqStock', async (...a) => captured.restore.push(['diem-tham-quan', ...a])],
    [writeModel, 'refundVoucherKdl', async (...a) => captured.voucherKdl.push(a[0])],
    [writeModel, 'refundVoucherSan', async (...a) => captured.voucherSan.push(a[0])],
    [writeModel, 'deleteTickets', async (...a) => captured.deleted.push(a.slice(0, 2))],
    [writeModel, 'insertFee', async (...a) => captured.fees.push(a[0])],
    [writeModel, 'updateSubCancelled', async (...a) => captured.updates.push(a[0])],
    [writeModel, 'recalcParent', async (...a) => captured.recalc.push(a[0])],
    [writeModel, 'insertRefund', async (...a) => captured.refunds.push(a[0])],
    [writeModel, 'insertCloneItinerary', async (...a) => captured.clones.push(a[0])],
    [hoaDonModel, 'insertSubStatus', async (...a) => captured.subStatus.push(a.slice(0, 3))],
    [hoaDonModel, 'insertParentStatus', async (...a) => captured.parentStatus.push(a.slice(0, 2))],
    [payeeModel, 'findOne', async (khMa, nhgMa, stk) => (
      captured.payee && captured.payee.nhg_ma === nhgMa && captured.payee.ttnt_kh_sotaikhoan === stk
        ? captured.payee : null
    )],
    [ltModel, 'lockCustomer', async () => {}],
    [ltModel, 'countOpen', async () => captured.openCount ?? 1],
    [ltModel, 'refreshDates', async (...a) => captured.refreshed.push(a[0])],
    [notification, 'notifyKh', async (...a) => captured.notifyKh.push(a[0])],
    [notification, 'notifyKdl', async (...a) => captured.notifyKdl.push(a[0])],
    [db, 'connect', async () => fakeClient()],
    ...overrides,
  ];
}

function newCaptured() {
  return {
    restore: [], voucherKdl: [], voucherSan: [], deleted: [], fees: [], updates: [],
    recalc: [], refunds: [], clones: [], subStatus: [], parentStatus: [], refreshed: [],
    notifyKh: [], notifyKdl: [], overdue: [], openCount: 1,
    payee: { nhg_ma: 'NHG000002', ttnt_kh_sotaikhoan: '9876543210', kh_ma: 'KH000001' },
  };
}

const token = (ma = 'HD000001') => encodeEntitySlug('Chuyến miền Tây', ma);

test('5A.1 Xem trước phí hủy: tính đúng %G, trả hạn hủy trước giờ nhận vé, không lộ *_ma', async () => {
  const captured = newCaptured();
  const minAt = new Date(Date.now() + 48 * HOUR);
  const dto = await withPatches(baseMocks(baseState({ minAt }), captured), () => cancelService.preview('KH000001', token()));

  assert.equal(dto.trang_thai, 'DA_THANH_TOAN');
  assert.equal(dto.co_the_huy, true);
  assert.deepEqual(dto.tong, {
    phi_huy: '110000.00', tien_hoan: '77000.00', da_thanh_toan: '187000.00', cho_thanh_toan: '0.00',
  });
  assert.equal(dto.don_con.length, 1);
  const sub = dto.don_con[0];
  assert.deepEqual(
    [sub.thanh_toan, sub.phi_huy, sub.tien_hoan, sub.phan_tram, sub.thoi_gian_doi],
    ['187000.00', '110000.00', '77000.00', '50.00', 3]
  );
  assert.equal(sub.gio_nhan_ve, minAt.toISOString());
  assert.equal(sub.han_huy_den, new Date(minAt.getTime() - 3 * HOUR).toISOString());
  assert.equal(sub.kdl_ten, 'Làng Du lịch Mỹ Khánh');
  assert.equal(decodeEntitySlug(sub.kdl_slug), 'KDL000001');
  const keys = Object.keys(sub);
  assert.ok(keys.every((key) => !key.endsWith('_ma')), `DTO lộ khóa nội bộ: ${keys.join(',')}`);
  assert.ok(!JSON.stringify(dto).includes('KDL000001'));
});

test('5A.2 Ba điều kiện hủy đơn đã trả: check-in / sát giờ nhận vé / tới giờ nhận vé', async () => {
  const cases = [
    [{ checkedIn: 2 }, /check-in/],
    [{ minAt: new Date(Date.now() + 2 * HOUR) }, /trong vòng 3 giờ trước giờ nhận vé/],
    [{ minAt: new Date(Date.now() - 1000) }, /nhận vé\/sử dụng dịch vụ/],
    [{ policies: [] }, /chính sách phí hủy/],
  ];
  for (const [over, pattern] of cases) {
    const captured = newCaptured();
    await withPatches(baseMocks(baseState(over), captured), async () => {
      await assert.rejects(
        () => cancelService.cancelOrderByCustomer('KH000001', token(), {}),
        (err) => err.status === 409 && pattern.test(err.message)
      );
    });
    assert.equal(captured.fees.length, 0);
    assert.equal(captured.parentStatus.length, 0);
  }
  // Khi đã quá giờ nhận vé với H > 0 chỉ báo 1 lý do, không lặp thừa thông báo "trong vòng 3 giờ".
  const lateDto = await withPatches(
    baseMocks(baseState({ minAt: new Date(Date.now() - 1000) }), newCaptured()),
    () => cancelService.preview('KH000001', token())
  );
  assert.equal(lateDto.don_con[0].ly_do.length, 1);
  assert.match(lateDto.don_con[0].ly_do[0], /nhận vé\/sử dụng dịch vụ/);
});

test('5A.3 Đơn chưa thanh toán: hủy 0đ, hoàn tồn + lượt voucher KDL/Sàn, không nhân bản', async () => {
  const captured = newCaptured();
  const state = baseState({
    order: { mgg_san_ma: 'MGGSAN000001' },
    subs: [pendingSub()],
    statuses: [{ kdl_ma: 'KDL000002', trang_thai: 'CHO_THANH_TOAN', thoidiem: new Date(Date.now() - HOUR) }],
    parentStatus: { trang_thai: 'CHO_THANH_TOAN' },
    policies: [],
  });
  const result = await withPatches(baseMocks(state, captured), () => cancelService.cancelOrderByCustomer('KH000001', token(), {}));

  assert.deepEqual([result.phi_huy, result.tien_hoan, result.so_kdl], ['0.00', '0.00', 1]);
  assert.deepEqual(captured.fees, []);
  assert.deepEqual(captured.refunds, []);
  assert.deepEqual(captured.voucherKdl, ['MGGKDL000002']);
  assert.deepEqual(captured.voucherSan, ['MGGSAN000001']);
  assert.equal(captured.deleted.length, 1);
  assert.equal(captured.restore.length, 2);
  assert.deepEqual(captured.subStatus[0], ['HD000001', 'KDL000002', 'DA_HUY']);
  assert.deepEqual(captured.parentStatus[0], ['HD000001', 'DA_HUY']);
  assert.equal(captured.clones.length, 1);
  assert.equal(result.lich_trinh_moi.lt_ten, 'Đặt lại - Chuyến miền Tây');
  assert.equal(decodeEntitySlug(result.lich_trinh_moi.lt_token), 'LT000001');
  assert.equal(captured.refreshed[0], 'LT000001');
});

test('5A.4 Hủy đơn đã trả: bắt buộc tài khoản nhận tiền, ghi phí + phiếu hoàn + thông báo', async () => {
  const captured = newCaptured();
  await withPatches(baseMocks(baseState(), captured), async () => {
    await assert.rejects(
      () => cancelService.cancelOrderByCustomer('KH000001', token(), { ly_do: 'Đổi kế hoạch' }),
      (err) => err.status === 422 && /tài khoản nhận tiền/i.test(err.message)
    );
    await assert.rejects(
      () => cancelService.cancelOrderByCustomer('KH000001', token(), {
        ly_do: 'Đổi kế hoạch', nhg_ma: 'NHG000002', ttnt_kh_sotaikhoan: '0000000000',
      }),
      (err) => err.status === 422 && /không thuộc tài khoản/i.test(err.message)
    );
  });
  assert.equal(captured.fees.length, 0);

  const result = await withPatches(baseMocks(baseState(), captured), () => cancelService.cancelOrderByCustomer(
    'KH000001', token(), { ly_do: 'Đổi kế hoạch', nhg_ma: 'NHG000002', ttnt_kh_sotaikhoan: '9876543210' }
  ));

  assert.deepEqual([result.phi_huy, result.tien_hoan, result.trang_thai], ['110000.00', '77000.00', 'DA_HUY']);
  assert.deepEqual(result.hoan_tien, [{ kdl_ten: 'Làng Du lịch Mỹ Khánh', so_tien: '77000.00' }]);
  assert.equal(captured.fees[0].ma, 'PPHDKDL000001');
  assert.equal(captured.fees[0].sotien, '110000.00');
  assert.match(captured.fees[0].mota, /Khách hủy đơn: Đổi kế hoạch/);
  assert.equal(captured.fees[0].ten, 'Phí hủy đơn - Làng Du lịch Mỹ Khánh');
  assert.deepEqual(captured.updates[0], {
    hd_kdl_ma: 'HD000001', kdl_ma: 'KDL000001', phu_phi: '110000.00', thuc_nhan: '100000.00',
  });
  assert.equal(captured.refunds[0].ma, 'HTKDL000001');
  assert.equal(captured.refunds[0].sotien, '77000.00');
  assert.match(captured.refunds[0].ten, /Hoàn tiền hủy đơn/);
  assert.equal(captured.refunds[0].nhg_ma, 'NHG000002');
  assert.equal(captured.refunds[0].ttnt_kh_sotaikhoan, '9876543210');
  assert.equal(captured.refunds[0].kh_ma, 'KH000001');
  assert.equal(captured.recalc[0], 'HD000001');
  assert.match(captured.notifyKh[0].noidung, /Phí hủy 110000\.00 đ và sẽ hoàn lại 77000\.00 đ/);
  assert.match(captured.notifyKdl[0].noidung, /Phí hủy 110000\.00 đ \(thực nhận sau chiết khấu Sàn 100000\.00 đ\)/);
  assert.equal(captured.notifyKdl[0].kdl_ma, 'KDL000001');
});

test('5A.5 Phí hủy 100%: hoàn 0đ nên không cần tài khoản nhận tiền, không sinh phiếu hoàn', async () => {
  const captured = newCaptured();
  const state = baseState({ policies: [policy({ pphd_kdl_phantram: '100.00', pphd_kdl_thoigiandoi: 24 })] });
  const result = await withPatches(baseMocks(state, captured), () => cancelService.cancelOrderByCustomer('KH000001', token(), {}));

  assert.deepEqual([result.phi_huy, result.tien_hoan], ['187000.00', '0.00']);
  assert.equal(captured.fees.length, 1);
  assert.equal(captured.fees[0].sotien, '187000.00');
  assert.equal(captured.updates[0].thuc_nhan, '170000.00');
  assert.deepEqual(captured.refunds, []);
  assert.equal(captured.clones.length, 1);
});

test('5A.6 Đơn nhiều KDL: chỉ thu phí phần đã trả, hoàn lượt voucher phần chưa trả, không hoàn voucher Sàn', async () => {
  const captured = newCaptured();
  const state = baseState({
    order: { mgg_san_ma: 'MGGSAN000001' },
    subs: [paidSub(), pendingSub()],
    statuses: [
      { kdl_ma: 'KDL000001', trang_thai: 'DA_THANH_TOAN', thoidiem: new Date(Date.now() - HOUR) },
      { kdl_ma: 'KDL000002', trang_thai: 'CHO_THANH_TOAN', thoidiem: new Date(Date.now() - HOUR) },
    ],
    parentStatus: { trang_thai: 'DA_THANH_TOAN' },
    policies: [policy()],
  });
  const result = await withPatches(baseMocks(state, captured), () => cancelService.cancelOrderByCustomer(
    'KH000001', token(), { nhg_ma: 'NHG000002', ttnt_kh_sotaikhoan: '9876543210' }
  ));

  assert.deepEqual([result.phi_huy, result.tien_hoan, result.so_kdl], ['110000.00', '77000.00', 2]);
  assert.deepEqual(captured.updates.map((row) => row.kdl_ma), ['KDL000001']);
  assert.deepEqual(captured.voucherKdl, ['MGGKDL000002']);
  assert.deepEqual(captured.voucherSan, []);
  assert.equal(captured.subStatus.length, 2);
  assert.equal(captured.notifyKdl.length, 2);
});

test('5A.7 Đủ 10 lịch trình mở thì không nhân bản lịch trình', async () => {
  const captured = newCaptured();
  captured.openCount = 10;
  const result = await withPatches(baseMocks(baseState(), captured), () => cancelService.cancelOrderByCustomer(
    'KH000001', token(), { nhg_ma: 'NHG000002', ttnt_kh_sotaikhoan: '9876543210' }
  ));
  assert.equal(result.lich_trinh_moi, null);
  assert.equal(captured.clones.length, 0);
});

test('5A.8 Tự động hủy đơn quá 24h: bỏ qua đơn đã hủy, không nhân bản lịch trình', async () => {
  const captured = newCaptured();
  captured.overdue = [{ hd_kdl_ma: 'HD000001', kh_ma: 'KH000001' }, { hd_kdl_ma: 'HD000002', kh_ma: 'KH000001' }];
  const state = baseState({
    order: { mgg_san_ma: 'MGGSAN000001' },
    subs: [pendingSub(), pendingSub({ kdl_ma: 'KDL000003', mgg_kdl_ma: null })],
    statuses: [
      { kdl_ma: 'KDL000002', trang_thai: 'CHO_THANH_TOAN', thoidiem: new Date(Date.now() - 30 * HOUR) },
      { kdl_ma: 'KDL000003', trang_thai: 'CHO_THANH_TOAN', thoidiem: new Date(Date.now() - 30 * HOUR) },
    ],
    parentStatus: { trang_thai: 'CHO_THANH_TOAN' },
    policies: [],
  });
  let call = 0;
  const overrides = [
    [cancelModel, 'findOrder', async () => (call === 0 ? state.order : null)],
    [cancelModel, 'listSubs', async () => { call += 1; return state.subs; }],
    [console, 'error', () => {}],
  ];
  const result = await withPatches(baseMocks(state, captured, overrides), () => cancelService.autoCancelExpiredUnpaidOrders());

  assert.deepEqual(result, { da_huy: 1 });
  assert.match(captured.parentStatus[0][1], /DA_HUY/);
  assert.equal(captured.fees.length, 0);
  assert.equal(captured.clones.length, 0);
  assert.deepEqual(captured.voucherSan, ['MGGSAN000001']);
  assert.match(captured.notifyKh[0].noidung, /quá 24 giờ|đã được hủy/);
});

test('5A.9 HTTP: /kh/don-hang/:hdToken/xem-truoc-phi-huy & /huy đúng vai trò, token sai 404, lý do quá dài 422', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000001' }, env.JWT_SECRET);
  const headers = (value) => ({ Authorization: `Bearer ${value}`, 'Content-Type': 'application/json' });
  const captured = newCaptured();

  try {
    await withPatches(baseMocks(baseState(), captured), async () => {
      const path = `${base}/kh/don-hang/${token()}`;
      assert.equal((await fetch(`${path}/xem-truoc-phi-huy`)).status, 401);
      assert.equal((await fetch(`${path}/xem-truoc-phi-huy`, { headers: headers(kdlToken) })).status, 403);
      const preview = await fetch(`${path}/xem-truoc-phi-huy`, { headers: headers(khToken) });
      assert.equal(preview.status, 200);
      const body = await preview.json();
      assert.equal(body.data.tong.phi_huy, '110000.00');
      assert.equal(body.data.don_con[0].kdl_slug.includes('~'), true);
      assert.equal((await fetch(`${base}/kh/don-hang/${encodeEntitySlug('x', 'HD000404')}/xem-truoc-phi-huy`, {
        headers: headers(khToken),
      })).status, 404);

      const longReason = 'x'.repeat(1001);
      const badBody = await fetch(`${path}/huy`, {
        method: 'POST', headers: headers(khToken), body: JSON.stringify({ ly_do: longReason }),
      });
      assert.equal(badBody.status, 422);

      const okRes = await fetch(`${path}/huy`, {
        method: 'POST', headers: headers(khToken),
        body: JSON.stringify({ ly_do: 'Đổi kế hoạch', nhg_ma: 'NHG000002', ttnt_kh_sotaikhoan: '9876543210' }),
      });
      assert.equal(okRes.status, 200);
      const okBody = await okRes.json();
      assert.equal(okBody.data.phi_huy, '110000.00');
      assert.equal(okBody.data.lich_trinh_moi.lt_ten, 'Đặt lại - Chuyến miền Tây');
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('5A.10 Đơn đã hủy/hoàn thành: chặn hủy lần 2 với 409 và không ghi gì', async () => {
  for (const [trang_thai, pattern] of [['DA_HUY', /đã được hủy/], ['HOAN_THANH', /đã hoàn thành/]]) {
    const captured = newCaptured();
    await withPatches(baseMocks(baseState({ parentStatus: { trang_thai } }), captured), async () => {
      await assert.rejects(
        () => cancelService.cancelOrderByCustomer('KH000001', token(), {}),
        (err) => err.status === 409 && pattern.test(err.message)
      );
    });
    assert.equal(captured.parentStatus.length, 0);
    assert.equal(captured.restore.length, 0);
  }
});

test('5A.11 Biên đúng hạn 24h, NULL và 0 của pphd_kdl_thoigiandoi', async () => {
  const fixedNow = Date.parse('2026-12-31T10:00:00.000Z');
  const origNow = Date.now;
  Date.now = () => fixedNow;
  try {
    // Đúng mốc 24h trước giờ nhận vé: chặn hủy.
    const exact = await withPatches(
      baseMocks(baseState({
        minAt: new Date(fixedNow + 24 * HOUR),
        policies: [policy({ pphd_kdl_thoigiandoi: 24 })],
      }), newCaptured()),
      () => cancelService.preview('KH000001', token())
    );
    assert.equal(exact.co_the_huy, false);
    assert.match(exact.don_con[0].ly_do[0], /trong vòng 24 giờ trước giờ nhận vé/);

    // Còn hơn 24h dù chỉ 1 giây: được phép hủy.
    const before = await withPatches(
      baseMocks(baseState({
        minAt: new Date(fixedNow + 24 * HOUR + 1000),
        policies: [policy({ pphd_kdl_thoigiandoi: 24 })],
      }), newCaptured()),
      () => cancelService.preview('KH000001', token())
    );
    assert.equal(before.co_the_huy, true);

    // NULL và 0: đều cho hủy đến sát giờ nhận vé, han_huy_den = gio_nhan_ve.
    for (const val of [null, 0]) {
      const future = new Date(fixedNow + 15 * 60 * 1000);
      const ok = await withPatches(
        baseMocks(baseState({
          minAt: future,
          policies: [policy({ pphd_kdl_thoigiandoi: val })],
        }), newCaptured()),
        () => cancelService.preview('KH000001', token())
      );
      assert.equal(ok.co_the_huy, true);
      assert.equal(ok.don_con[0].han_huy_den, future.toISOString());

      const blocked = await withPatches(
        baseMocks(baseState({
          minAt: new Date(fixedNow),
          policies: [policy({ pphd_kdl_thoigiandoi: val })],
        }), newCaptured()),
        () => cancelService.preview('KH000001', token())
      );
      assert.equal(blocked.co_the_huy, false);
      assert.match(blocked.don_con[0].ly_do[0], /nhận vé\/sử dụng dịch vụ/);
    }
  } finally {
    Date.now = origNow;
  }
});

test('5A.12 Đơn đa KDL: đối chiếu đúng giờ nhận vé riêng từng KDL và giữ lưới an toàn toàn đơn', async () => {
  const fixedNow = Date.parse('2026-12-31T10:00:00.000Z');
  const origNow = Date.now;
  Date.now = () => fixedNow;
  try {
    const kdlATime = new Date(fixedNow + 48 * HOUR);
    const kdlBTime = new Date(fixedNow + 10 * HOUR);
    const multiState = baseState({
      subs: [paidSub(), pendingSub()],
      statuses: [
        { kdl_ma: 'KDL000001', trang_thai: 'DA_THANH_TOAN', thoidiem: new Date(fixedNow - HOUR) },
        { kdl_ma: 'KDL000002', trang_thai: 'DA_THANH_TOAN', thoidiem: new Date(fixedNow - HOUR) },
      ],
      minAt: kdlBTime,
      minAtByKdl: [
        { kdl_ma: 'KDL000001', thoidiem: kdlATime },
        { kdl_ma: 'KDL000002', thoidiem: kdlBTime },
      ],
      policies: [
        policy({ kdl_ma: 'KDL000001', pphd_kdl_thoigiandoi: 24 }),
        policy({ kdl_ma: 'KDL000002', pphd_kdl_thoigiandoi: 24 }),
      ],
    });
    const dto = await withPatches(baseMocks(multiState, newCaptured()), () => cancelService.preview('KH000001', token()));
    assert.equal(dto.co_the_huy, false);
    assert.deepEqual(dto.don_con[0].ly_do, []);
    assert.match(dto.don_con[1].ly_do[0], /trong vòng 24 giờ trước giờ nhận vé/);
    assert.equal(dto.ly_do.length, 1);
    assert.match(dto.ly_do[0], /Cồn Sơn/);

    // KDL A còn 48h (DA_THANH_TOAN), KDL B quá giờ (CHO_THANH_TOAN): lưới an toàn vẫn chặn, không đổ lỗi KDL A.
    const unpaidLateState = baseState({
      subs: [paidSub(), pendingSub()],
      statuses: [
        { kdl_ma: 'KDL000001', trang_thai: 'DA_THANH_TOAN', thoidiem: new Date(fixedNow - HOUR) },
        { kdl_ma: 'KDL000002', trang_thai: 'CHO_THANH_TOAN', thoidiem: new Date(fixedNow - HOUR) },
      ],
      minAt: new Date(fixedNow - HOUR),
      minAtByKdl: [
        { kdl_ma: 'KDL000001', thoidiem: kdlATime },
        { kdl_ma: 'KDL000002', thoidiem: new Date(fixedNow - HOUR) },
      ],
      policies: [policy({ kdl_ma: 'KDL000001', pphd_kdl_thoigiandoi: 24 })],
    });
    const dto2 = await withPatches(baseMocks(unpaidLateState, newCaptured()), () => cancelService.preview('KH000001', token()));
    assert.equal(dto2.co_the_huy, false);
    assert.deepEqual(dto2.don_con[0].ly_do, []);
    assert.equal(dto2.don_con[1].han_huy_den, null);
    assert.match(dto2.ly_do[0], /Đơn hàng có mục đã tới thời điểm nhận vé/);
  } finally {
    Date.now = origNow;
  }
});
