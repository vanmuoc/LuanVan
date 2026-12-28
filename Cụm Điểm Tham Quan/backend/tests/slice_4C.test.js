process.env.NODE_ENV = 'test';

/**
 * Gói 4C — Thanh toán nhiều Thẻ VietQR Realtime, SePay Webhook tiền vào & Giám sát sàn
 * ([KH-11], [SAN-09]). Mock tầng model (không đụng DB thật), test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const model = require('../src/models/common/sepayWebhookModel');
const sanModel = require('../src/models/san/sanInvoiceMonitorModel');
const sepayService = require('../src/services/common/sepayWebhookService');
const sanService = require('../src/services/san/sanInvoiceMonitorService');
const notification = require('../src/shared/services/notificationService');
const ticketIssue = require('../src/services/kh/ticketIssueHelper');
const { encodeEntitySlug, decodeEntitySlug } = require('../src/shared/utils/slugToken');
const { verifyHmac } = require('../src/shared/utils/sepaySignature');

const OWNER = {
  loai: 'kdl', owner_ma: 'KDL000001', sotaikhoan: '1903888999001', secret: 's3cret', nhg_ma: 'NHG000001',
};

const INVOICE = {
  hd_kdl_ma: 'HD000001', kdl_ma: 'KDL000001', hdtkdl_tongtienthanhtoan: '187000.00',
  kh_ma: 'KH000001', kdl_ten: 'Làng Du lịch Mỹ Khánh', lt_ten: 'Chuyến miền Tây',
};

function payload(over = {}) {
  return {
    id: 'SEPAY-1', gateway: 'Vietcombank', accountNumber: '1903888999001',
    code: 'HDKDL000001', content: 'Thanh toan HDKDL000001', transferType: 'IN',
    transferAmount: '187000', referenceCode: 'FT1', transactionDate: '2026-02-03 10:00:00',
    ...over,
  };
}

function fakeClient(captured) {
  return {
    query: async (sql, params) => {
      captured.sql.push({ sql, params });
      if (/AS max_num FROM/.test(sql)) return { rows: [{ max_num: '0' }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
    release: () => {},
  };
}

function newCaptured() {
  return { sql: [], gdsp: [], result: [], subStatus: [], parentStatus: [], tickets: [], notify: [] };
}

function webhookMocks(captured, overrides = []) {
  return [
    [model, 'findPayeeByToken', async () => OWNER],
    [model, 'findDefaultPayeeByKdl', async () => OWNER],
    [model, 'insertTransaction', async (data) => {
      captured.gdsp.push(data);
      return { gdsp_ma: data.gdsp_ma };
    }],
    [model, 'updateResult', async (...args) => captured.result.push(args.slice(0, 4))],
    [model, 'findInvoiceByMadoisoat', async () => INVOICE],
    [model, 'findLatestSubStatus', async () => ({ ttd_ma: 'CHO_THANH_TOAN' })],
    [model, 'listLatestSubStatuses', async () => [{ kdl_ma: 'KDL000001', ttd_ma: 'DA_THANH_TOAN' }]],
    [model, 'findLatestParentStatus', async () => ({ ttd_ma: 'CHO_THANH_TOAN' })],
    [model, 'insertSubStatus', async (...args) => captured.subStatus.push(args.slice(0, 3))],
    [model, 'insertParentStatus', async (...args) => captured.parentStatus.push(args.slice(0, 2))],
    [ticketIssue, 'issueTicketsForSubOrder', async (...args) => captured.tickets.push(args.slice(0, 2))],
    [notification, 'notifyKh', async (data) => captured.notify.push(['kh', data.kh_ma])],
    [notification, 'notifyKdl', async (data) => captured.notify.push(['kdl', data.kdl_ma])],
    [db, 'connect', async () => fakeClient(captured)],
    ...overrides,
  ];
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

test('4C.1 Xác thực webhook: token lạ 404, secret sai/thiếu 401, Apikey & Bearer đúng đều qua', async () => {
  await withPatches([[model, 'findPayeeByToken', async () => null]], async () => {
    await assert.rejects(
      () => sepayService.handle('token-la', 'Apikey s3cret', payload()),
      (err) => err.status === 404 && err.code === 'NOT_FOUND'
    );
  });
  await withPatches([[model, 'findPayeeByToken', async () => OWNER]], async () => {
    await assert.rejects(() => sepayService.handle('tok', 'Apikey sai', payload()), (err) => err.status === 401);
    await assert.rejects(() => sepayService.handle('tok', undefined, payload()), (err) => err.status === 401);
    await assert.rejects(() => sepayService.handle('tok', 'Apikey s3cret-thua', payload()), (err) => err.status === 401);
  });
  assert.equal(sepayService.verifySecret('Apikey s3cret', 's3cret'), true);
  assert.equal(sepayService.verifySecret('Bearer s3cret', 's3cret'), true);
  assert.equal(sepayService.verifySecret('apikey S3CRET', 's3cret'), false);
});

test('4C.1b Xác thực webhook HMAC-SHA256 của SePay (X-SePay-Signature + timestamp)', () => {
  const rawBody = Buffer.from(JSON.stringify({ id: 'SEPAY-HMAC', transferType: 'IN' }));
  const ts = String(Math.floor(Date.now() / 1000));
  const sign = (secret, stamp = ts) =>
    `sha256=${crypto.createHmac('sha256', secret).update(`${stamp}.`).update(rawBody).digest('hex')}`;

  assert.equal(verifyHmac(sign('s3cret'), ts, rawBody, 's3cret'), true);
  assert.equal(verifyHmac(sign('s3cret'), ts, rawBody, 'sai-secret'), false);
  assert.equal(verifyHmac(sign('s3cret'), ts, Buffer.from('{}'), 's3cret'), false);
  assert.equal(verifyHmac('', ts, rawBody, 's3cret'), false);
  const oldTs = String(Number(ts) - 600);
  assert.equal(verifyHmac(sign('s3cret', oldTs), oldTs, rawBody, 's3cret'), false);
});

test('4C.2 Khớp HDKDL: ghi log, chốt đơn con, phát hành vé, chốt đơn cha khi mọi KDL đã trả', async () => {
  const captured = newCaptured();
  const result = await withPatches(webhookMocks(captured), () =>
    sepayService.handle('tok', 'Apikey s3cret', payload())
  );
  assert.equal(result.duplicated, false);
  assert.equal(result.matched, true);
  assert.equal(result.madoisoat, 'HDKDL000001');
  assert.equal(result.trang_thai, 'DA_THANH_TOAN');
  assert.equal(result.da_thanh_toan_toan_don, true);

  assert.equal(captured.gdsp.length, 1);
  assert.equal(captured.gdsp[0].gdsp_sepay_id, 'SEPAY-1');
  assert.equal(captured.gdsp[0].gdsp_sotien, '187000.00');
  assert.equal(captured.gdsp[0].gdsp_loaigiaodich, 'IN');
  assert.equal(captured.gdsp[0].gdsp_madoisoat, 'HDKDL000001');
  assert.equal(captured.gdsp[0].gdsp_thoidiemgiaodich instanceof Date, true);

  assert.deepEqual(captured.subStatus, [['HD000001', 'KDL000001', 'DA_THANH_TOAN']]);
  assert.deepEqual(captured.tickets, [['HD000001', 'KDL000001']]);
  assert.deepEqual(captured.parentStatus, [['HD000001', 'DA_THANH_TOAN']]);
  assert.deepEqual(captured.notify, [['kh', 'KH000001'], ['kdl', 'KDL000001']]);
  assert.equal(captured.result.at(-1)[2], true);
});

test('4C.3 Đơn đa KDL còn KDL chưa trả: chỉ chốt đơn con, KHÔNG chốt đơn cha', async () => {
  const captured = newCaptured();
  const result = await withPatches(
    webhookMocks(captured, [[model, 'listLatestSubStatuses', async () => [
      { kdl_ma: 'KDL000001', ttd_ma: 'DA_THANH_TOAN' },
      { kdl_ma: 'KDL000002', ttd_ma: 'CHO_THANH_TOAN' },
    ]]]),
    () => sepayService.handle('tok', 'Apikey s3cret', payload())
  );
  assert.equal(result.matched, true);
  assert.equal(result.da_thanh_toan_toan_don, false);
  assert.deepEqual(captured.parentStatus, []);
  assert.equal(captured.tickets.length, 1);
});

test('4C.4 Chuyển thiếu tiền hoặc sai số tài khoản: không chốt đơn, ghi lý do vào kết quả', async () => {
  const captured = newCaptured();
  const under = await withPatches(webhookMocks(captured), () =>
    sepayService.handle('tok', 'Apikey s3cret', payload({ transferAmount: '100000' }))
  );
  assert.equal(under.matched, false);
  assert.match(under.message, /thiếu/);
  assert.deepEqual(captured.subStatus, []);
  assert.deepEqual(captured.tickets, []);

  const wrongAcc = await withPatches(webhookMocks(newCaptured()), () =>
    sepayService.handle('tok', 'Apikey s3cret', payload({ accountNumber: '999999' }))
  );
  assert.equal(wrongAcc.matched, false);
  assert.match(wrongAcc.message, /Sai số tài khoản/);
});

test('4C.5 Tiền ra, mã phiếu 5C, nội dung không mã, webhook Sàn: chỉ ghi log chưa khớp', async () => {
  const cases = [
    ['tiền ra', null, payload({ transferType: 'OUT' }), /tiền ra/],
    ['PTTPS', null, payload({ code: 'PTTPS000001', content: 'TTPS' }), /Gói 5C/],
    ['PTTG', null, payload({ code: '', content: 'chuyen PTTG000009 giup' }), /Gói 5C/],
    ['không mã', null, payload({ code: '', content: 'nap tien' }), /Không bóc tách/],
    ['tài khoản Sàn', { loai: 'san', owner_ma: 'SAN000001', sotaikhoan: '1903888999001', secret: 's3cret' },
      payload(), /tài khoản Sàn/],
  ];
  for (const [label, owner, body, pattern] of cases) {
    const captured = newCaptured();
    const patches = webhookMocks(captured);
    if (owner) patches.push([model, 'findPayeeByToken', async () => owner]);
    const result = await withPatches(patches, () => sepayService.handle('tok', 'Apikey s3cret', body));
    assert.equal(result.matched, false, label);
    assert.match(result.message, pattern, label);
    assert.deepEqual(captured.subStatus, [], label);
    assert.equal(captured.gdsp.length, 1, `${label}: vẫn phải lưu log giao dịch`);
  }
});

test('4C.6 Idempotency: SePay retry trùng gdsp_sepay_id trả duplicated, không chốt lại đơn/vé', async () => {
  const captured = newCaptured();
  const result = await withPatches(
    webhookMocks(captured, [[model, 'insertTransaction', async () => null]]),
    () => sepayService.handle('tok', 'Apikey s3cret', payload())
  );
  assert.deepEqual(result, { duplicated: true, matched: false, madoisoat: 'HDKDL000001' });
  assert.deepEqual(captured.subStatus, []);
  assert.deepEqual(captured.tickets, []);
  assert.deepEqual(captured.parentStatus, []);
});

test('4C.7 Giả lập SePay (dev): dựng đúng payload theo đơn con của khách, chặn đơn người khác', async () => {
  const captured = newCaptured();
  const sub = {
    hd_kdl_ma: 'HD000001', kdl_ma: 'KDL000001', hdtkdl_madoisoat: 'HDKDL000001',
    hdtkdl_tongtienthanhtoan: '187000.00',
  };
  const result = await withPatches(
    webhookMocks(captured, [[model, 'findOwnedSubOrder', async () => sub]]),
    () => sepayService.simulateForOrder('KH000001', {
      hd_token: encodeEntitySlug('Chuyến miền Tây', 'HD000001'),
      kdl_slug: encodeEntitySlug('Làng Du lịch Mỹ Khánh', 'KDL000001'),
    })
  );
  assert.equal(result.matched, true);
  assert.equal(captured.gdsp[0].gdsp_sepay_id, 'DEV-HDKDL000001');
  assert.equal(captured.gdsp[0].gdsp_sotien, '187000.00');

  await withPatches([[model, 'findOwnedSubOrder', async () => null]], async () => {
    await assert.rejects(
      () => sepayService.simulateForOrder('KH000001', {
        hd_token: encodeEntitySlug('x', 'HD000404'),
        kdl_slug: encodeEntitySlug('y', 'KDL000001'),
      }),
      (err) => err.status === 404
    );
  });
});

function invoiceRow(over = {}) {
  return {
    hd_kdl_ma: 'HD000001', hd_kdl_thoidiemlap: new Date('2026-02-03T00:00:00Z'), lt_ma: 'LT000009',
    lt_ten: 'Chuyến miền Tây', kh_ten: 'Nguyễn Văn A', hd_kdl_tongtienthanhtoan: '234500.00',
    trangthai: 'CHO_THANH_TOAN', thoidiem_trangthai: new Date('2026-02-03T01:00:00Z'),
    so_kdl: 2, so_da_thanh_toan: 1, so_hoan_thanh: 0, tong_ve: 3, ve_da_checkin: 1,
    ...over,
  };
}

test('4C.8 Giám sát sàn: lọc token KDL/ngày hợp lệ, meta phân trang, ẩn mã gốc', async () => {
  const seen = [];
  const data = await withPatches(
    [
      [sanModel, 'listInvoices', async (params, limit, offset) => {
        seen.push(['list', params, limit, offset]);
        return [invoiceRow()];
      }],
      [sanModel, 'countInvoices', async (params) => {
        seen.push(['count', params]);
        return 1;
      }],
    ],
    () => sanService.listInvoices({
      page: '2', pageSize: '10', trangthai: 'CHO_THANH_TOAN',
      kdl_token: encodeEntitySlug('Làng Du lịch Mỹ Khánh', 'KDL000001'),
      tu_ngay: '2026-02-01', den_ngay: '2026-02-28', phi_san: 'chua', tro_gia: 'da', q: 'miền',
    })
  );
  assert.equal(seen[0][1][0], 'CHO_THANH_TOAN');
  assert.equal(seen[0][1][1], 'KDL000001');
  assert.deepEqual(seen[0][1].slice(2), ['2026-02-01', '2026-02-28', 'chua', 'da', 'miền']);
  assert.deepEqual([seen[0][2], seen[0][3]], [10, 10]);
  assert.deepEqual(data.meta, { page: 2, pageSize: 10, total: 1, totalPages: 1 });
  assert.equal(data.items[0].hd_kdl_ma, undefined);
  assert.equal(decodeEntitySlug(data.items[0].hd_token), 'HD000001');
  assert.equal(data.items[0].so_da_thanh_toan, 1);

  await withPatches([[sanModel, 'listInvoices', async () => []]], async () => {
    await assert.rejects(
      () => sanService.listInvoices({ tu_ngay: '03/02/2026' }),
      (err) => err.status === 422
    );
    await assert.rejects(
      () => sanService.listInvoices({ kdl_token: 'slug-rac~abc' }),
      (err) => err.status === 422
    );
  });
});

test('4C.9 Chi tiết hóa đơn sàn: ẩn khóa gốc, gắn ve_tong/ve_da_checkin theo từng KDL', async () => {
  const data = await withPatches(
    [
      [sanModel, 'findInvoice', async () => invoiceRow({ lt_ma: 'LT000009' })],
      [sanModel, 'listSubOrderRows', async () => [{
        hd_kdl_ma: 'HD000001', kdl_ma: 'KDL000001', kdl_ten: 'Làng Du lịch Mỹ Khánh',
        hdtkdl_madoisoat: 'HDKDL000001', hdtkdl_tongtienthanhtoan: '187000.00',
        hdtkdl_tienkdlthucnhan: '198000.00', hdtkdl_tongtiengiamkdl: '0.00', hdtkdl_tongtiengiamsan: '0.00',
        da_tat_toan: false, da_tra_tro_gia: false, trangthai: 'DA_THANH_TOAN',
      }]],
      [sanModel, 'listTicketsByLt', async () => [
        { loai: 'diem-tham-quan', ma_ve: 'VEDTQ000001', kdl_ma: 'KDL000001', checkin: null },
        { loai: 'diem-tham-quan', ma_ve: 'VEDTQ000002', kdl_ma: 'KDL000001', checkin: new Date() },
      ]],
    ],
    () => sanService.invoiceDetail(encodeEntitySlug('Chuyến miền Tây', 'HD000001'))
  );
  assert.equal(data.tong_ve, 2);
  assert.equal(data.ve_da_checkin, 1);
  assert.equal(data.don_con[0].kdl_ma, undefined);
  assert.equal(decodeEntitySlug(data.don_con[0].kdl_slug), 'KDL000001');
  assert.equal(data.don_con[0].ma_doi_soat, 'HDKDL000001');
  assert.equal(data.don_con[0].ve_tong, 2);
  assert.equal(data.don_con[0].ve_da_checkin, 1);
});

test('4C.10 Nhật ký SePay: lọc loại/khớp/ngày, map đúng DTO không lộ khóa nội bộ', async () => {
  const seen = [];
  const data = await withPatches(
    [
      [sanModel, 'listTransactions', async (params, limit, offset) => {
        seen.push([params, limit, offset]);
        return [{
          gdsp_sepay_id: 'SEPAY-9', gdsp_nganhang: 'Vietcombank', gdsp_sotaikhoan: '1903888999001',
          gdsp_loaigiaodich: 'IN', gdsp_sotien: '187000.00', gdsp_noidung: 'HDKDL000001',
          gdsp_madoisoat: 'HDKDL000001', gdsp_mathamchieu: 'FT1',
          gdsp_thoidiemgiaodich: new Date('2026-02-03T03:00:00Z'), gdsp_thoidiemnhan: new Date(),
          gdsp_dakhop: true, gdsp_ketqua: 'Đã thanh toán',
        }];
      }],
      [sanModel, 'countTransactions', async () => 1],
    ],
    () => sanService.listSepay({ loai: 'in', khop: '1', q: 'HDKDL' })
  );
  assert.deepEqual(seen[0][0], ['IN', true, null, null, 'HDKDL']);
  assert.equal(data.items[0].sepay_id, 'SEPAY-9');
  assert.equal(data.items[0].dakhop, true);
  assert.equal(data.items[0].gdsp_ma, undefined);
  assert.equal(data.meta.total, 1);
});

test('4C.11 HTTP: webhook công khai không cần JWT, /san/hoa-don bắt buộc vai trò Sàn', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const sanToken = jwt.sign({ role: 'SAN', stmdtdl_ma: 'SAN000001' }, env.JWT_SECRET);
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000001' }, env.JWT_SECRET);
  const captured = newCaptured();
  try {
    await withPatches(
      [
        ...webhookMocks(captured),
        [model, 'findPayeeByToken', async (token) => (token === 'tok' ? OWNER : null)],
        [model, 'insertTransaction', async () => null],
        [sanService, 'listInvoices', async () => ({ items: [invoiceRow()], meta: { page: 1, pageSize: 10, total: 1, totalPages: 1 } })],
      ],
      async () => {
        const post = (token, auth) => fetch(`${base}/public/webhooks/sepay/${token}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) },
          body: JSON.stringify(payload()),
        });
        assert.equal((await post('token-la', 'Apikey s3cret')).status, 404);
        assert.equal((await post('tok', 'Apikey sai')).status, 401);
        const dup = await post('tok', 'Apikey s3cret');
        assert.equal(dup.status, 200);
        assert.equal((await dup.json()).data.duplicated, true);

        assert.equal((await fetch(`${base}/san/hoa-don`)).status, 401);
        assert.equal((await fetch(`${base}/san/hoa-don`, { headers: { Authorization: `Bearer ${kdlToken}` } })).status, 403);
        const list = await fetch(`${base}/san/hoa-don`, { headers: { Authorization: `Bearer ${sanToken}` } });
        assert.equal(list.status, 200);
        assert.equal((await list.json()).data.items.length, 1);
      }
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
