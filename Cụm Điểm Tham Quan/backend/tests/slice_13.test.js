process.env.NODE_ENV = 'test';

/**
 * NC-04 — Thanh toán QR tức thì sau khi đặt đơn + giữ chỗ 3 phút.
 * Mock tầng model (không đụng DB thật) để kiểm tra: hạn giữ chỗ suy ra từ thời điểm lập đơn,
 * hủy giữ chỗ trả lịch trình về giỏ bằng bản sao, webhook trả muộn báo hoàn tiền, giỏ hiển thị thẻ đang giữ.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const cancelModel = require('../src/models/kh/khCancelOrderModel');
const writeModel = require('../src/models/kh/khCancelOrderWriteModel');
const holdModel = require('../src/models/kh/khHoldOrderModel');
const holdWriteModel = require('../src/models/kh/khHoldOrderWriteModel');
const hoaDonModel = require('../src/models/kh/hoaDonKhModel');
const ltModel = require('../src/models/kh/lichTrinhModel');
const ltDetailModel = require('../src/models/kh/chiTietLichTrinhModel');
const orderRead = require('../src/models/kh/khOrderReadModel');
const ticketRead = require('../src/models/kh/khTicketReadModel');
const sepayModel = require('../src/models/common/sepayWebhookModel');
const notification = require('../src/shared/services/notificationService');
const incidentRefund = require('../src/services/common/incidentRefundService');
const paymentWindow = require('../src/services/kh/paymentWindow');
const cancelService = require('../src/services/kh/khCancelOrderService');
const holdService = require('../src/services/kh/khHoldCancelService');
const orderQuery = require('../src/services/kh/khOrderQueryService');
const ltQuery = require('../src/services/kh/lichTrinhQueryService');
const sepayService = require('../src/services/common/sepayWebhookService');
const checkoutLock = require('../src/models/kh/checkoutLockModel');
const { encodeEntitySlug, decodeEntitySlug } = require('../src/shared/utils/slugToken');

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

const fakeClient = () => ({ query: async () => ({ rows: [], rowCount: 0 }), release: () => {} });
const token = (ma = 'HD000001') => encodeEntitySlug('Chuyến miền Tây', ma);
const secondsAgo = (value) => new Date(Date.now() - value * 1000);

function pendingSub(over = {}) {
  return {
    kdl_ma: 'KDL000001',
    kdl_ten: 'Làng Du lịch Mỹ Khánh',
    hdtkdl_tongtienthanhtoan: '187000.00',
    hdtkdl_tongtiendichvu: '187000.00',
    hdtkdl_tongtientiemthamquan: '0.00',
    hdtkdl_tongtienchieckhaudv: '0.00',
    hdtkdl_tongtienchieckhaudtq: '0.00',
    hdtkdl_tienkdlthucnhan: '187000.00',
    mgg_kdl_ma: null,
    ...over,
  };
}

function paidSub(over = {}) {
  return pendingSub({ kdl_ma: 'KDL000002', kdl_ten: 'Cồn Sơn', ...over });
}

function cancelMocks(state, captured, overrides = []) {
  return [
    [cancelModel, 'findOrder', async (hdMa) => (hdMa === state.order.hd_kdl_ma ? state.order : null)],
    [holdModel, 'lockSubs', async (...args) => captured.locked.push(args.slice(0, 1))],
    [cancelModel, 'getItinerary', async () => ({
      lt_ma: state.order.lt_ma, lt_ten: 'Chuyến miền Tây', lt_mota: null,
      lt_ngaybatdau: '2026-12-20', lt_ngayketthuc: '2026-12-22',
    })],
    [cancelModel, 'listSubs', async () => state.subs],
    [cancelModel, 'listSubStatuses', async () => state.statuses],
    [cancelModel, 'getParentStatus', async () => state.parentStatus],
    [cancelModel, 'listStockLines', async () => [
      { loai: 'diem-tham-quan', ma: 'DTQ000002', dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPVKDL000001', ngay: '2026-12-21', soluong: 1 },
      { loai: 'dich-vu', ma: 'DVKDL000002', dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPVKDL000001', ngay: '2026-12-20', soluong: 2 },
    ]],
    [writeModel, 'restoreDvStock', async (...args) => captured.restore.push(['dich-vu', args[0].ma])],
    [writeModel, 'restoreDtqStock', async (...args) => captured.restore.push(['diem-tham-quan', args[0].ma])],
    [holdWriteModel, 'decrementDvPurchase', async (...args) => captured.purchase.push(['dich-vu', ...args.slice(0, 2)])],
    [holdWriteModel, 'decrementDtqPurchase', async (...args) => captured.purchase.push(['diem-tham-quan', ...args.slice(0, 2)])],
    [writeModel, 'refundVoucherKdl', async (...args) => captured.voucherKdl.push(args[0])],
    [writeModel, 'refundVoucherSan', async (...args) => captured.voucherSan.push(args[0])],
    [writeModel, 'deleteTickets', async (...args) => captured.deleted.push(args.slice(0, 2))],
    [writeModel, 'recalcParent', async () => {}],
    [holdWriteModel, 'reopenItinerary', async (...args) => captured.reopened.push(args.slice(0, 2))],
    [writeModel, 'insertCloneItinerary', async (...args) => captured.clones.push(args[0])],
    [hoaDonModel, 'insertSubStatus', async (...args) => captured.subStatus.push(args.slice(0, 3))],
    [hoaDonModel, 'insertParentStatus', async (...args) => captured.parentStatus.push(args.slice(0, 2))],
    [notification, 'notifyKh', async (data) => captured.notifyKh.push(data)],
    [notification, 'notifyKdl', async (data) => captured.notifyKdl.push(data)],
    [notification, 'notifySan', async (data) => captured.notifySan.push(data)],
    [db, 'connect', async () => fakeClient()],
    ...overrides,
  ];
}

function newCaptured() {
  return {
    locked: [], restore: [], purchase: [], voucherKdl: [], voucherSan: [], deleted: [],
    reopened: [], clones: [], subStatus: [], parentStatus: [], notifyKh: [], notifyKdl: [],
    notifySan: [], result: [], sql: [],
  };
}

function holdState(over = {}) {
  return {
    order: {
      hd_kdl_ma: 'HD000001', kh_ma: 'KH000001', lt_ma: 'LT000001',
      mgg_san_ma: over.mgg_san_ma ?? 'MGGSAN000001', hd_kdl_thoidiemlap: secondsAgo(200),
    },
    subs: over.subs || [pendingSub()],
    statuses: over.statuses || [{ kdl_ma: 'KDL000001', trang_thai: 'CHO_THANH_TOAN', thoidiem: secondsAgo(190) }],
    parentStatus: over.parentStatus || { trang_thai: 'CHO_THANH_TOAN' },
  };
}

test('13.1 Hạn giữ chỗ suy ra từ thời điểm lập đơn theo env, không cần cột DB', async () => {
  await withPatches(
    [[env, 'PAYMENT_HOLD_SECONDS', 180], [env, 'PAYMENT_GRACE_SECONDS', 60]],
    () => {
      const createdAt = new Date('2026-12-28T10:00:00.000Z');
      const marks = paymentWindow.deadlines(createdAt);
      assert.equal(marks.hanThanhToan.toISOString(), '2026-12-28T10:03:00.000Z');
      assert.equal(marks.hetAnHan.toISOString(), '2026-12-28T10:04:00.000Z');
      assert.equal(paymentWindow.expireAfterSeconds(), 240);

      const window = paymentWindow.windowOf(createdAt, new Date('2026-12-28T10:01:30.000Z').getTime());
      assert.equal(window.so_giay_con_lai, 90);
      assert.equal(window.qua_han, false);
      assert.equal(window.da_het_an_han, false);

      const hetHan = paymentWindow.windowOf(createdAt, new Date('2026-12-28T10:03:30.000Z').getTime());
      assert.equal(hetHan.qua_han, true);
      assert.equal(hetHan.da_het_an_han, false);
      assert.equal(hetHan.so_giay_an_han_con_lai, 30);

      const quaAnHan = paymentWindow.windowOf(createdAt, new Date('2026-12-28T10:05:00.000Z').getTime());
      assert.equal(quaAnHan.da_het_an_han, true);
      assert.equal(quaAnHan.so_giay_con_lai, 0);
    }
  );
});

test('13.2 Chi tiết đơn trả hạn thanh toán; hết hạn thì khóa QR, trả một phần thì vẫn trả tiếp', async () => {
  const detailFor = (order, subs, statuses, parentStatus) => withPatches(
    [
      [orderRead, 'findOwnedOrder', async () => order],
      [orderRead, 'listSubOrders', async () => subs],
      [orderRead, 'listParentStatuses', async () => [parentStatus]],
      [orderRead, 'listSubStatuses', async () => statuses],
      [orderRead, 'loadOrderLines', async () => []],
      [ticketRead, 'listOrderTickets', async () => []],
      [orderRead, 'listBankInfos', async () => []],
      [incidentRefund, 'loadOrderExtras', async () => () => ({})],
    ],
    () => orderQuery.detail('KH000001', token())
  );

  const baseOrder = (seconds) => ({
    hd_kdl_ma: 'HD000001', lt_ma: 'LT000001', lt_ten: 'Chuyến miền Tây',
    hd_kdl_thoidiemlap: secondsAgo(seconds), hd_kdl_ghichu: null,
    hd_kdl_tongtiendichvu: '187000.00', hd_kdl_tongtiendiemthamquan: '0.00',
    hd_kdl_tongtienchieckhaudv: '0.00', hd_kdl_tongtienchieckhaudtq: '0.00',
    hd_kdl_tongtienphuphi: '0.00', hd_kdl_tongtiengiamkdl: '0.00',
    hd_kdl_tongtiengiamsan: '0.00', hd_kdl_tongtienthanhtoan: '187000.00',
  });

  const trongHan = await detailFor(
    baseOrder(10),
    [pendingSub()],
    [{ kdl_ma: 'KDL000001', ttd_ma: 'CHO_THANH_TOAN', thoidiem: secondsAgo(9), ghichu: null }],
    { ttd_ma: 'CHO_THANH_TOAN', thoidiem: secondsAgo(9), ghichu: null }
  );
  assert.equal(trongHan.dang_giu_cho, true);
  assert.equal(trongHan.co_the_thanh_toan, true);
  assert.equal(trongHan.qua_han, false);
  assert.ok(trongHan.so_giay_con_lai > 100 && trongHan.so_giay_con_lai <= 180);
  assert.equal(trongHan.don_con[0].co_the_thanh_toan, true);

  const trongAnHan = await detailFor(
    baseOrder(200),
    [pendingSub()],
    [{ kdl_ma: 'KDL000001', ttd_ma: 'CHO_THANH_TOAN', thoidiem: secondsAgo(199), ghichu: null }],
    { ttd_ma: 'CHO_THANH_TOAN', thoidiem: secondsAgo(199), ghichu: null }
  );
  assert.equal(trongAnHan.qua_han, true);
  assert.equal(trongAnHan.da_het_an_han, false);
  assert.equal(trongAnHan.dang_giu_cho, true);
  assert.equal(trongAnHan.co_the_thanh_toan, false);

  const quaHan = await detailFor(
    baseOrder(400),
    [pendingSub()],
    [{ kdl_ma: 'KDL000001', ttd_ma: 'CHO_THANH_TOAN', thoidiem: secondsAgo(399), ghichu: null }],
    { ttd_ma: 'CHO_THANH_TOAN', thoidiem: secondsAgo(399), ghichu: null }
  );
  assert.equal(quaHan.da_het_an_han, true);
  assert.equal(quaHan.dang_giu_cho, false);
  assert.equal(quaHan.co_the_thanh_toan, false);

  const motPhan = await detailFor(
    baseOrder(400),
    [pendingSub(), paidSub()],
    [
      { kdl_ma: 'KDL000001', ttd_ma: 'CHO_THANH_TOAN', thoidiem: secondsAgo(399), ghichu: null },
      { kdl_ma: 'KDL000002', ttd_ma: 'DA_THANH_TOAN', thoidiem: secondsAgo(100), ghichu: null },
    ],
    { ttd_ma: 'CHO_THANH_TOAN', thoidiem: secondsAgo(399), ghichu: null }
  );
  assert.equal(motPhan.da_tra_mot_phan, true);
  assert.equal(motPhan.dang_giu_cho, false);
  assert.equal(motPhan.co_the_thanh_toan, true);
  assert.equal(motPhan.don_con.find((sub) => sub.kdl_ten === 'Cồn Sơn').co_the_thanh_toan, false);
});

test('13.3 hasPendingOrder bỏ qua đơn chờ đã quá hạn giữ chỗ (đã hủy lazy trước đó)', async () => {
  const seen = [];
  const client = { query: async (sql, params) => { seen.push({ sql, params }); return { rows: [] }; } };
  const result = await checkoutLock.hasPendingOrder('KH000001', client, 240);
  assert.equal(result, false);
  assert.deepEqual(seen[0].params, ['KH000001', 240]);
  assert.match(seen[0].sql, /h\.hd_kdl_thoidiemlap >= NOW\(\) - \(\$2::int \* INTERVAL '1 second'\)/);
  assert.match(seen[0].sql, /t\.ttd_ma = 'DA_THANH_TOAN'/);
});

test('13.4 Hủy giữ chỗ: hoàn tồn + lượt mua, trả lịch trình về giỏ bằng bản sao, không báo KDL', async () => {
  const captured = newCaptured();
  const state = holdState();
  const result = await withPatches(cancelMocks(state, captured), () => holdService.cancelHeldOrder('KH000001', token()));

  assert.equal(result.da_huy, true);
  assert.equal(result.trang_thai, 'DA_HUY');
  assert.equal(result.da_mo_lai_lich_trinh, true);
  assert.equal(result.lich_trinh_moi.lt_ten, 'Chuyến miền Tây');
  assert.equal(decodeEntitySlug(result.lich_trinh_moi.lt_token), 'LT000001');
  assert.deepEqual(captured.reopened, []);
  assert.deepEqual(captured.subStatus, [['HD000001', 'KDL000001', 'DA_HUY']]);
  assert.deepEqual(captured.parentStatus, [['HD000001', 'DA_HUY']]);
  assert.equal(captured.clones.length, 1);
  assert.equal(captured.clones[0].lt_ma_goc, 'LT000001');
  assert.equal(captured.clones[0].lt_ten, 'Chuyến miền Tây');
  assert.deepEqual(captured.notifyKdl, []);
  assert.match(captured.notifyKh[0].noidung, /giữ trong giỏ/);
  assert.deepEqual(captured.voucherSan, ['MGGSAN000001']);
  // Hoàn tồn đúng thứ tự checkout: toàn bộ DV trước, rồi DTQ; kèm giảm lượt mua.
  assert.deepEqual(captured.restore, [['dich-vu', 'DVKDL000002'], ['diem-tham-quan', 'DTQ000002']]);
  assert.deepEqual(captured.purchase, [['dich-vu', 'DVKDL000002', 2], ['diem-tham-quan', 'DTQ000002', 1]]);
});

test('13.5 Hủy giữ chỗ idempotent: đã có KDL trả tiền thì không hủy, không hoàn tồn', async () => {
  const captured = newCaptured();
  const state = holdState({
    subs: [pendingSub(), paidSub()],
    statuses: [
      { kdl_ma: 'KDL000001', trang_thai: 'CHO_THANH_TOAN', thoidiem: secondsAgo(190) },
      { kdl_ma: 'KDL000002', trang_thai: 'DA_THANH_TOAN', thoidiem: secondsAgo(100) },
    ],
  });
  const result = await withPatches(cancelMocks(state, captured), () => holdService.cancelHeldOrder('KH000001', token()));

  assert.equal(result.da_huy, false);
  assert.equal(result.ly_do, 'DA_CO_THANH_TOAN');
  assert.deepEqual(captured.restore, []);
  assert.deepEqual(captured.reopened, []);
  assert.deepEqual(captured.subStatus, []);
  assert.deepEqual(captured.parentStatus, []);
});

test('13.6 Giỏ lịch trình hiển thị thẻ đang giữ chỗ kèm hạn thanh toán', async () => {
  const seen = [];
  await withPatches(
    [[db, 'query', async (sql, params) => { seen.push({ sql, params }); return { rows: [] }; }]],
    () => ltModel.listOpen('KH000001', 240)
  );
  assert.deepEqual(seen[0].params, ['KH000001', 240]);
  assert.match(seen[0].sql, /giu_cho_hd_ma/);
  assert.match(seen[0].sql, /lt\.lt_dadat = FALSE OR h\.hd_kdl_ma IS NOT NULL/);

  const data = await withPatches(
    [
      [ltModel, 'listOpen', async () => [{
        lt_ma: 'LT000001', lt_ten: 'Chuyến miền Tây', lt_mota: null,
        lt_ngaybatdau: '2026-12-20', lt_ngayketthuc: '2026-12-22',
        lt_thoidiemcapnhat: new Date(), lt_dadat: true,
        giu_cho_hd_ma: 'HD000001', giu_cho_thoidiemlap: secondsAgo(60),
      }]],
      [ltDetailModel, 'listDichVuByLts', async () => []],
      [ltDetailModel, 'listDtqByLts', async () => []],
    ],
    () => ltQuery.list('KH000001')
  );
  assert.equal(data[0].dang_giu_cho, true);
  assert.equal(decodeEntitySlug(data[0].giu_cho.hd_token), 'HD000001');
  assert.ok(data[0].giu_cho.so_giay_con_lai > 0);
  assert.ok(data[0].giu_cho.han_thanh_toan);
});

test('13.7 Webhook trả muộn sau khi hủy: không phát hành vé, ghi log chưa khớp, báo KDL + Sàn', async () => {
  const captured = newCaptured();
  const owner = {
    loai: 'kdl', owner_ma: 'KDL000001', sotaikhoan: '1903888999001', secret: 's3cret', nhg_ma: 'NHG000001',
  };
  const invoice = {
    hd_kdl_ma: 'HD000001', kdl_ma: 'KDL000001', hdtkdl_tongtienthanhtoan: '187000.00',
    kh_ma: 'KH000001', kdl_ten: 'Làng Du lịch Mỹ Khánh', lt_ten: 'Chuyến miền Tây',
  };
  const payload = {
    id: 'SEPAY-LATE', gateway: 'Vietcombank', accountNumber: '1903888999001',
    code: 'HDKDL000001', content: 'Thanh toan HDKDL000001', transferType: 'IN',
    transferAmount: '187000', referenceCode: 'FT1', transactionDate: '2026-12-28 10:00:00',
  };

  const result = await withPatches(
    [
      [sepayModel, 'findPayeeByToken', async () => owner],
      [sepayModel, 'insertTransaction', async () => ({ gdsp_ma: 'GDSP000001' })],
      [sepayModel, 'updateResult', async (...args) => captured.result.push(args.slice(0, 4))],
      [sepayModel, 'findInvoiceByMadoisoat', async () => invoice],
      [sepayModel, 'findLatestParentStatus', async () => ({ ttd_ma: 'DA_HUY' })],
      [sepayModel, 'findLatestSubStatus', async () => ({ ttd_ma: 'DA_HUY' })],
      [sepayModel, 'insertSubStatus', async (...args) => captured.subStatus.push(args.slice(0, 3))],
      [sepayModel, 'insertParentStatus', async () => {}],
      [notification, 'notifyKh', async (data) => captured.notifyKh.push(data)],
      [notification, 'notifyKdl', async (data) => captured.notifyKdl.push(data)],
      [notification, 'notifySan', async (data) => captured.notifySan.push(data)],
      [db, 'connect', async () => fakeClient()],
    ],
    () => sepayService.handle('tok', 'Apikey s3cret', payload)
  );

  assert.equal(result.matched, false);
  assert.equal(result.can_hoan_tien, true);
  assert.match(result.message, /hoàn tiền/);
  assert.equal(captured.subStatus.length, 0);
  assert.equal(captured.result[0][2], false);
  assert.match(captured.result[0][3], /hoàn tiền/);
  assert.equal(captured.notifyKdl.length, 1);
  assert.equal(captured.notifySan.length, 1);
  assert.equal(captured.notifyKh.length, 0);
});

test('13.8 HTTP: /huy-giu-cho bắt buộc KH, token người khác 404', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000001' }, env.JWT_SECRET);
  const headers = (value) => ({ Authorization: `Bearer ${value}`, 'Content-Type': 'application/json' });
  const captured = newCaptured();

  try {
    await withPatches(cancelMocks(holdState(), captured), async () => {
      const path = `${base}/kh/don-hang/${token()}/huy-giu-cho`;
      assert.equal((await fetch(path, { method: 'POST' })).status, 401);
      assert.equal((await fetch(path, { method: 'POST', headers: headers(kdlToken) })).status, 403);

      const ok = await fetch(path, { method: 'POST', headers: headers(khToken) });
      assert.equal(ok.status, 200);
      assert.equal((await ok.json()).data.da_huy, true);

      const other = await fetch(`${base}/kh/don-hang/${encodeEntitySlug('x', 'HD000404')}/huy-giu-cho`, {
        method: 'POST', headers: headers(khToken),
      });
      assert.equal(other.status, 404);
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

