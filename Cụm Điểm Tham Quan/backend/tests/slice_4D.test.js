process.env.NODE_ENV = 'test';

/**
 * Gói 4D — Xuất trình vé điện tử Mobile & Soát vé Check-in KDL ([KH-19], [KDL-14]).
 * Mock tầng model (không đụng DB thật), test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const readModel = require('../src/models/kdl/kdlOrderReadModel');
const ticketModel = require('../src/models/kdl/kdlTicketReadModel');
const refundModel = require('../src/models/common/refundModel');
const checkinModel = require('../src/models/kdl/kdlOrderCheckinModel');
const expiryModel = require('../src/models/kdl/kdlOrderExpiryModel');
const sepayModel = require('../src/models/common/sepayWebhookModel');
const khTicketModel = require('../src/models/kh/khTicketReadModel');
const statusService = require('../src/services/kdl/kdlSubOrderStatusService');
const checkinService = require('../src/services/kdl/kdlOrderCheckinService');
const ticketPassService = require('../src/services/kh/khTicketPassService');
const notification = require('../src/shared/services/notificationService');
const { encodeEntitySlug, decodeEntitySlug } = require('../src/shared/utils/slugToken');

const todayVN = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
const shiftDay = (days) => {
  const d = new Date(`${todayVN()}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

function fakeClient() {
  return { query: async () => ({ rows: [], rowCount: 0 }), release: () => {} };
}

function newCaptured() {
  return { updates: [], subStatus: [], parentStatus: [], notify: [], finish: [] };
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

function orderRow(over = {}) {
  return {
    hd_kdl_ma: 'HD000001', kdl_ma: 'KDL000001', hdtkdl_madoisoat: 'HDKDL000001',
    hdtkdl_tongtienthanhtoan: '187000.00', hdtkdl_tienkdlthucnhan: '198000.00',
    hdtkdl_tongtienphuphi: '0.00', hdtkdl_tongtiendichvu: '120000.00',
    hdtkdl_tongtiendiemthamquan: '100000.00', hdtkdl_tongtienchieckhaudv: '10000.00',
    hdtkdl_tongtienchieckhaudtq: '10000.00', hdtkdl_tongtiengiamkdl: '3000.00',
    hdtkdl_tongtiengiamsan: '0.00', hd_kdl_thoidiemlap: new Date('2026-12-20T01:00:00Z'),
    lt_ma: 'LT000001', lt_ten: 'Chuyến miền Tây', lt_ngaybatdau: '2026-12-20', lt_ngayketthuc: '2026-12-22',
    kh_ten: 'Lưu Văn Mược', kh_sdt: '0798239093', trangthai: 'DA_THANH_TOAN',
    thoidiem_trangthai: new Date('2026-12-20T02:00:00Z'), tong_ve: 2, da_checkin: 0,
    ...over,
  };
}

function ticketRow(over = {}) {
  return {
    ma_ve: 'VEDV000001', loai: 'dich-vu', ma: 'DVKDL000001', ten: 'Tour chèo xuồng',
    kdv_ten: 'Khu A', khung_gio: '07:00 - 10:00', ngay: todayVN(), gio: '08:00',
    dtv_ten: 'Người lớn', checkin: null, ghichu: null, ...over,
  };
}

function baseMocks(captured, overrides = []) {
  return [
    [expiryModel, 'listExpiredSubOrders', async () => []],
    [readModel, 'listOrders', async () => [orderRow()]],
    [readModel, 'countOrders', async () => 1],
    [readModel, 'findOrder', async () => orderRow()],
    [readModel, 'lockSubOrder', async () => ({ hd_kdl_ma: 'HD000001', kdl_ma: 'KDL000001', lt_ma: 'LT000001' })],
    [ticketModel, 'listTickets', async () => [ticketRow()]],
    [refundModel, 'listForSub', async () => []],
    [ticketModel, 'findTicketByCode', async (ma) => (ma === 'VEDV000001'
      ? { ma_ve: ma, kdl_ma: 'KDL000001', hd_kdl_ma: 'HD000001', lt_ten: 'Chuyến miền Tây' }
      : null)],
    [checkinModel, 'findLatestSubStatus', async () => ({ trang_thai: 'DA_THANH_TOAN' })],
    [checkinModel, 'listSubStatuses', async () => [
      { trang_thai: 'DA_THANH_TOAN', thoidiem: new Date('2026-12-20T02:00:00Z'), ghichu: null },
    ]],
    [checkinModel, 'updateCheckin', async (...args) => captured.updates.push(args)],
    [checkinModel, 'countUnchecked', async () => 0],
    [checkinModel, 'listLatestSubStatuses', async () => [{ kdl_ma: 'KDL000001', trang_thai: 'HOAN_THANH' }]],
    [checkinModel, 'findLatestParentStatus', async () => ({ trang_thai: 'DA_THANH_TOAN' })],
    [checkinModel, 'insertSubStatus', async (...args) => captured.subStatus.push(args)],
    [checkinModel, 'insertParentStatus', async (...args) => captured.parentStatus.push(args)],
    [checkinModel, 'lockParentOrder', async () => ({ hd_kdl_ma: 'HD000001' })],
    [checkinModel, 'findNotifyInfo', async () => ({ kh_ma: 'KH000001', lt_ten: 'Chuyến miền Tây', kdl_ten: 'Làng Du lịch Mỹ Khánh' })],
    [expiryModel, 'hasPassedLastShift', async () => ({ qua_gio: true })],
    [statusService, 'finishSub', async (...args) => { captured.finish.push(args.slice(1)); return true; }],
    [khTicketModel, 'listTicketsByCustomer', async () => []],
    [notification, 'notifyKh', async (data) => captured.notify.push(data.kh_ma)],
    [db, 'connect', async () => fakeClient()],
    ...overrides,
  ];
}

test('4D.1 Vá 4C: đếm KDL đã thanh toán gồm cả HOAN_THANH & khóa dòng đơn con khi webhook', async () => {
  const monitorSrc = fs.readFileSync(
    path.resolve(__dirname, '../src/models/san/sanInvoiceMonitorModel.js'), 'utf8'
  );
  assert.match(monitorSrc, /IN \('DA_THANH_TOAN', 'HOAN_THANH'\)\) AS so_da_thanh_toan/);

  const calls = [];
  const client = {
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (/FROM hoadonkdltheokdl/.test(sql)) {
        return { rows: [{ hd_kdl_ma: 'HD000001', kdl_ma: 'KDL000001', hdtkdl_tongtienthanhtoan: '187000.00' }] };
      }
      return { rows: [{ kh_ma: 'KH000001', kdl_ten: 'Làng Du lịch Mỹ Khánh', lt_ten: 'Chuyến miền Tây' }] };
    },
  };
  const invoice = await sepayModel.findInvoiceByMadoisoat('HDKDL000001', 'KDL000001', client);
  // NC-04: khóa đơn cha TRƯỚC rồi mới khóa dòng con (cùng thứ tự với luồng hủy giữ chỗ).
  assert.doesNotMatch(calls[0].sql, /FOR UPDATE/);
  assert.match(calls[1].sql, /FROM hoadonkhudulich[\s\S]*FOR UPDATE/);
  assert.match(calls[2].sql, /FROM hoadonkdltheokdl[\s\S]*FOR UPDATE/);
  assert.equal(calls.length, 4);
  assert.equal(invoice.kh_ma, 'KH000001');
  assert.equal(invoice.kdl_ten, 'Làng Du lịch Mỹ Khánh');
  assert.equal(invoice.hdtkdl_tongtienthanhtoan, '187000.00');

  const missing = await sepayModel.findInvoiceByMadoisoat('HDKDL999999', 'KDL000001', {
    query: async () => ({ rows: [] }),
  });
  assert.equal(missing, null);
});

test('4D.2 Danh sách đơn KDL: tự chốt quá giờ, lọc trạng thái/ngày, ẩn khóa gốc, meta phân trang', async () => {
  const captured = newCaptured();
  const seen = [];
  const data = await withPatches(
    baseMocks(captured, [
      [readModel, 'listOrders', async (params, limit, offset) => {
        seen.push([params, limit, offset]);
        return [orderRow()];
      }],
    ]),
    () => checkinService.listOrders('KDL000001', {
      page: '2', pageSize: '10', trangthai: 'DA_THANH_TOAN', tu_ngay: '2026-12-01', den_ngay: '2026-12-31', q: 'miền',
    })
  );
  assert.deepEqual(seen[0][0].slice(0, 2), ['KDL000001', 'DA_THANH_TOAN']);
  assert.deepEqual(seen[0][0].slice(2), ['2026-12-01', '2026-12-31', 'miền']);
  assert.deepEqual([seen[0][1], seen[0][2]], [10, 10]);
  assert.deepEqual(data.meta, { page: 2, pageSize: 10, total: 1, totalPages: 1 });
  assert.equal(data.items[0].hd_kdl_ma, undefined);
  assert.equal(decodeEntitySlug(data.items[0].hd_token), 'HD000001');
  assert.equal(data.items[0].tong.thanh_toan, '187000.00');
  assert.deepEqual([data.items[0].ve_tong, data.items[0].ve_da_checkin], [2, 0]);

  await withPatches(baseMocks(newCaptured()), async () => {
    await assert.rejects(
      () => checkinService.listOrders('KDL000001', { tu_ngay: '03/12/2026' }),
      (err) => err.status === 422
    );
  });
});

test('4D.3 Chi tiết phần đơn: vé có slug, chỉ cho chốt khi Đã thanh toán và đã qua ca cuối', async () => {
  const captured = newCaptured();
  const data = await withPatches(
    baseMocks(captured, [
      [readModel, 'findOrder', async () => orderRow({ trangthai: 'DA_THANH_TOAN' })],
      [ticketModel, 'listTickets', async () => [ticketRow({ checkin: new Date('2026-12-20T03:00:00Z') })]],
    ]),
    () => checkinService.detail('KDL000001', encodeEntitySlug('Chuyến miền Tây', 'HD000001'))
  );
  assert.equal(decodeEntitySlug(data.ve[0].slug), 'DVKDL000001');
  assert.equal(data.ve[0].da_checkin, true);
  assert.equal(data.co_the_chot, true);
  assert.equal(data.lich_su.length, 1);

  const notPaid = await withPatches(
    baseMocks(newCaptured(), [[readModel, 'findOrder', async () => orderRow({ trangthai: 'CHO_THANH_TOAN' })]]),
    () => checkinService.detail('KDL000001', encodeEntitySlug('Chuyến miền Tây', 'HD000001'))
  );
  assert.equal(notPaid.co_the_chot, false);

  await withPatches(baseMocks(newCaptured()), async () => {
    await assert.rejects(
      () => checkinService.detail('KDL000001', 'slug-rac~abc'),
      (err) => err.status === 404
    );
    await assert.rejects(
      () => withPatches([[readModel, 'findOrder', async () => null]], () => (
        checkinService.detail('KDL000001', encodeEntitySlug('x', 'HD000404'))
      )),
      (err) => err.status === 404
    );
  });
});

test('4D.4 Check-in: chặn sai trạng thái/trùng vé/sai ngày, cập nhật đúng bảng và tự chốt khi đủ 100%', async () => {
  const captured = newCaptured();
  const tickets = [
    ticketRow({ ma_ve: 'VEDV000001', loai: 'dich-vu' }),
    ticketRow({ ma_ve: 'VEDTQ000001', loai: 'diem-tham-quan', ma: 'DTQ000001', ten: 'Cầu đi bộ' }),
  ];
  const result = await withPatches(
    baseMocks(captured, [
      [ticketModel, 'listTickets', async () => tickets],
      [checkinModel, 'countUnchecked', async () => 0],
    ]),
    () => checkinService.checkin('KDL000001', {
      hd_token: encodeEntitySlug('Chuyến miền Tây', 'HD000001'),
      ve_ma_list: ['vedv000001', 'VEDTQ000001', 'vedv000001'],
      ghichu: '  Khách đến đủ  ',
    })
  );
  assert.deepEqual(result, { da_checkin: 2, con_lai: 0, hoan_thanh: true });
  assert.deepEqual(captured.updates.map((x) => x[0]), ['dich-vu', 'diem-tham-quan']);
  assert.deepEqual(captured.updates[0][1], ['VEDV000001']);
  assert.equal(captured.updates[0][3], 'Khách đến đủ');
  assert.equal(captured.finish[0][2], 'Đã check-in đủ 100% vé');

  const rejectCase = (overrides, pattern) => withPatches(baseMocks(newCaptured(), overrides), async () => {
    await assert.rejects(
      () => checkinService.checkin('KDL000001', {
        hd_token: encodeEntitySlug('Chuyến miền Tây', 'HD000001'),
        ve_ma_list: ['VEDV000001'],
      }),
      (err) => err.status === 422 && pattern.test(err.message)
    );
  });
  await rejectCase([[checkinModel, 'findLatestSubStatus', async () => ({ trang_thai: 'HOAN_THANH' })]], /Đã thanh toán/);
  await rejectCase([[ticketModel, 'listTickets', async () => [ticketRow({ checkin: new Date() })]]], /đã check-in/);
  await rejectCase([[ticketModel, 'listTickets', async () => [ticketRow({ ngay: '2000-01-01' })]]], /sai ngày/);
  await rejectCase([[ticketModel, 'listTickets', async () => [ticketRow({ ma_ve: 'VEDV999999' })]]], /không thuộc phần đơn/);
});

test('4D.5 Hoàn tác check-in: chỉ khi còn Đã thanh toán, xóa đúng vé và trả số vé còn lại', async () => {
  const captured = newCaptured();
  const result = await withPatches(
    baseMocks(captured, [
      [ticketModel, 'listTickets', async () => [ticketRow({ checkin: new Date('2026-12-20T03:00:00Z') })]],
      [checkinModel, 'countUnchecked', async () => 1],
    ]),
    () => checkinService.undo('KDL000001', {
      hd_token: encodeEntitySlug('Chuyến miền Tây', 'HD000001'),
      ve_ma_list: ['VEDV000001'],
    })
  );
  assert.deepEqual(result, { da_hoan_tac: 1, con_lai: 1, hoan_thanh: false });
  assert.deepEqual(captured.updates[0].slice(0, 2), ['dich-vu', ['VEDV000001']]);
  assert.equal(captured.updates[0][2], null);
  assert.equal(captured.updates[0][3], null);

  await withPatches(
    baseMocks(newCaptured(), [[checkinModel, 'findLatestSubStatus', async () => ({ trang_thai: 'HOAN_THANH' })]]),
    async () => {
      await assert.rejects(
        () => checkinService.undo('KDL000001', {
          hd_token: encodeEntitySlug('Chuyến miền Tây', 'HD000001'),
          ve_ma_list: ['VEDV000001'],
        }),
        (err) => err.status === 422
      );
    }
  );
});

test('4D.6 Chốt hoàn tất thủ công: chặn khi chưa qua ca cuối, chốt khi đã quá giờ', async () => {
  const captured = newCaptured();
  const result = await withPatches(
    baseMocks(captured, [[expiryModel, 'hasPassedLastShift', async () => ({ qua_gio: true })]]),
    () => checkinService.complete('KDL000001', { hd_token: encodeEntitySlug('Chuyến miền Tây', 'HD000001') })
  );
  assert.deepEqual(result, { hoan_thanh: true });
  assert.equal(captured.finish[0][2], 'KDL chốt hoàn tất quá giờ');

  await withPatches(
    baseMocks(newCaptured(), [[expiryModel, 'hasPassedLastShift', async () => ({ qua_gio: false })]]),
    async () => {
      await assert.rejects(
        () => checkinService.complete('KDL000001', { hd_token: encodeEntitySlug('Chuyến miền Tây', 'HD000001') }),
        (err) => err.status === 422 && /ca phục vụ cuối/.test(err.message)
      );
    }
  );
});

test('4D.7 Tự động chốt quá giờ: chỉ chốt phần đơn còn Đã thanh toán và đồng bộ đơn cha', async () => {
  const captured = newCaptured();
  const result = await withPatches(
    baseMocks(captured, [
      [expiryModel, 'listExpiredSubOrders', async () => [
        { hd_kdl_ma: 'HD000001', kdl_ma: 'KDL000001' },
        { hd_kdl_ma: 'HD000002', kdl_ma: 'KDL000001' },
      ]],
      [checkinModel, 'findLatestSubStatus', async (hdMa) => ({ trang_thai: hdMa === 'HD000001' ? 'DA_THANH_TOAN' : 'HOAN_THANH' })],
      [checkinModel, 'listLatestSubStatuses', async () => [{ kdl_ma: 'KDL000001', trang_thai: 'HOAN_THANH' }]],
      [checkinModel, 'findLatestParentStatus', async () => ({ trang_thai: 'DA_THANH_TOAN' })],
    ]),
    () => checkinService.autoCompleteExpiredPaidSubOrders()
  );
  assert.deepEqual(result, { da_chot: 1 });
  assert.equal(captured.subStatus.length, 1);
  assert.equal(captured.subStatus[0][2], 'HOAN_THANH');
  assert.equal(captured.parentStatus.length, 1);
  assert.deepEqual(captured.parentStatus[0].slice(0, 2), ['HD000001', 'HOAN_THANH']);
  assert.deepEqual(captured.notify, ['KH000001']);
});

test('4D.8 Quét mã vé: chuẩn hóa chữ hoa, chặn vé KDL khác (403) và vé không tồn tại (404)', async () => {
  const found = await withPatches(baseMocks(newCaptured()), () => checkinService.scan('KDL000001', ' vedv000001 '));
  assert.equal(found.ma_ve, 'VEDV000001');
  assert.equal(decodeEntitySlug(found.hd_token), 'HD000001');

  await withPatches(baseMocks(newCaptured()), async () => {
    await assert.rejects(
      () => checkinService.scan('KDL000002', 'VEDV000001'),
      (err) => err.status === 403
    );
    await assert.rejects(
      () => checkinService.scan('KDL000001', 'VEDV999999'),
      (err) => err.status === 404
    );
  });
});

test('4D.9 Vé của tôi: chia nhóm hôm nay/sắp đi/đã dùng và không lộ khóa nội bộ', async () => {
  const rows = [
    ticketRow({ ma_ve: 'VEDV000001' }),
    ticketRow({ ma_ve: 'VEDV000002', ngay: shiftDay(2) }),
    ticketRow({ ma_ve: 'VEDV000003', checkin: new Date() }),
    ticketRow({ ma_ve: 'VEDTQ000001', loai: 'diem-tham-quan', ma: 'DTQ000001', ten: 'Cầu đi bộ', ngay: shiftDay(-1) }),
    ticketRow({ ma_ve: 'VEDV000004', trang_thai: 'HOAN_THANH' }),
  ].map((row) => ({ ...row, kdl_ma: 'KDL000001', kdl_ten: 'Làng Du lịch Mỹ Khánh', lt_ten: 'Chuyến miền Tây', hd_kdl_ma: 'HD000001', trang_thai: row.trang_thai || 'DA_THANH_TOAN' }));
  const data = await withPatches(
    [[khTicketModel, 'listTicketsByCustomer', async () => rows]],
    () => ticketPassService.listMyTickets('KH000001')
  );
  assert.deepEqual(data.nhom, { hom_nay: 1, sap_di: 1, da_dung: 3 });
  const first = data.items.find((x) => x.ma_ve === 'VEDV000001');
  assert.equal(first.nhom, 'hom_nay');
  assert.equal(first.hd_kdl_ma, undefined);
  assert.equal(decodeEntitySlug(first.hd_token), 'HD000001');
  assert.equal(decodeEntitySlug(first.kdl_slug), 'KDL000001');
  assert.equal(decodeEntitySlug(first.slug), 'DVKDL000001');
  assert.equal(data.items.find((x) => x.ma_ve === 'VEDTQ000001').nhom, 'da_dung');
});

test('4D.11 Chống race: auto-complete khóa phần đơn trước khi đọc trạng thái, syncParent khóa đơn cha', async () => {
  const expirySrc = fs.readFileSync(path.resolve(__dirname, '../src/models/kdl/kdlOrderExpiryModel.js'), 'utf8');
  assert.match(expirySrc, /ORDER BY s\.hd_kdl_ma, s\.kdl_ma/);

  const calls = [];
  const patches = baseMocks(newCaptured()).filter(([obj, key]) => !(obj === statusService && key === 'finishSub'));
  const result = await withPatches([
    ...patches,
    [expiryModel, 'listExpiredSubOrders', async () => [{ hd_kdl_ma: 'HD000001', kdl_ma: 'KDL000001' }]],
    [readModel, 'lockSubOrder', async (hd, kdl) => {
      calls.push(`lock-sub:${hd}:${kdl}`);
      return { hd_kdl_ma: hd, kdl_ma: kdl, lt_ma: 'LT000001' };
    }],
    [checkinModel, 'findLatestSubStatus', async () => { calls.push('read-sub-status'); return { trang_thai: 'DA_THANH_TOAN' }; }],
    [checkinModel, 'insertSubStatus', async () => { calls.push('insert-sub'); }],
    [checkinModel, 'lockParentOrder', async () => { calls.push('lock-parent'); return { hd_kdl_ma: 'HD000001' }; }],
    [checkinModel, 'listLatestSubStatuses', async () => {
      calls.push('read-subs');
      return [{ kdl_ma: 'KDL000001', trang_thai: 'HOAN_THANH' }];
    }],
    [checkinModel, 'insertParentStatus', async () => { calls.push('insert-parent'); }],
  ], () => checkinService.autoCompleteExpiredPaidSubOrders());

  assert.deepEqual(result, { da_chot: 1 });
  assert.equal(calls[0], 'lock-sub:HD000001:KDL000001');
  assert.ok(calls.indexOf('lock-sub:HD000001:KDL000001') < calls.indexOf('read-sub-status'));
  assert.ok(calls.indexOf('insert-sub') < calls.indexOf('lock-parent'));
  assert.ok(calls.indexOf('lock-parent') < calls.indexOf('read-subs'));
  assert.ok(calls.indexOf('read-subs') < calls.indexOf('insert-parent'));

  const second = [];
  const blocked = await withPatches([
    [checkinModel, 'lockParentOrder', async () => { second.push('lock-parent'); return null; }],
    [checkinModel, 'listLatestSubStatuses', async () => { second.push('read-subs'); return []; }],
  ], () => statusService.syncParent(fakeClient(), 'HD000404'));
  assert.equal(blocked, false);
  assert.deepEqual(second, ['lock-parent']);
});

test('4D.10 HTTP: /kh/ve-cua-toi và /kdl/don-hang đúng vai trò; route /ve/:ma không bị /:hdToken nuốt', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000001' }, env.JWT_SECRET);
  const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);
  const headers = (token) => ({ Authorization: `Bearer ${token}` });

  try {
    await withPatches(baseMocks(newCaptured()), async () => {
      assert.equal((await fetch(`${base}/kh/ve-cua-toi`)).status, 401);
      assert.equal((await fetch(`${base}/kh/ve-cua-toi`, { headers: headers(kdlToken) })).status, 403);
      assert.equal((await fetch(`${base}/kh/ve-cua-toi`, { headers: headers(khToken) })).status, 200);

      assert.equal((await fetch(`${base}/kdl/don-hang`, { headers: headers(khToken) })).status, 403);
      const list = await fetch(`${base}/kdl/don-hang`, { headers: headers(kdlToken) });
      assert.equal(list.status, 200);
      assert.equal((await list.json()).data.items.length, 1);

      const scan = await fetch(`${base}/kdl/don-hang/ve/vedv000001`, { headers: headers(kdlToken) });
      assert.equal(scan.status, 200);
      assert.equal((await scan.json()).data.ma_ve, 'VEDV000001');
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
