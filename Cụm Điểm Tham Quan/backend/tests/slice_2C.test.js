process.env.NODE_ENV = 'test';

/**
 * Gói 2C — Dịch vụ / Điểm tham quan (media, bảng giá, tồn vé theo ngày).
 * Mock tầng model để kiểm tra nghiệp vụ thuần; guard sở hữu dùng db.query giả;
 * phần phân quyền chạy HTTP thật qua Express app.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const dvModel = require('../src/models/kdl/dichVuKdlModel');
const dvPriceStock = require('../src/models/kdl/dichVuPriceStockModel');
const dtqModel = require('../src/models/kdl/diemThamQuanModel');
const dtqPriceStock = require('../src/models/kdl/dtqPriceStockModel');
const dvService = require('../src/services/kdl/dichVuKdlService');
const dtqService = require('../src/services/kdl/diemThamQuanService');
const guard = require('../src/shared/services/ownershipGuard');
const v = require('../src/validators/kdl/kdlProductValidator');

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

const SAMPLE_KHUNG_GIO = [
  { kgpvkdl_ten: 'Ca sáng', kgpvkdl_batdau: '08:00', kgpvkdl_ketthuc: '12:00', kgpvkdl_trangthai: true },
];

const DV_BODY = {
  dvkdl_ten: 'Vé cáp treo',
  dvkdl_mota: 'Bao gồm khứ hồi',
  dvkdl_sovetoidatrongngay: 200,
  dmdvkdl_ma: 'DMDV000001',
  ndv_ma: 'NDV000001',
  ldvkql_ma: 'LDVQ000001',
  kdv_ma: ['KDV000001'],
  khung_gio: SAMPLE_KHUNG_GIO,
};

const DTQ_BODY = {
  dtq_ten: 'Đỉnh núi',
  dtq_mota: 'Ngắm toàn cảnh',
  dtq_sovetoidatrongngay: 120,
  dmdtq_ma: 'DMDTQ000001',
  kdv_ma: 'KDV000001',
  ldtq_ma: 'LDTQ000001',
  ndv_ma: 'NDV000001',
  khung_gio: SAMPLE_KHUNG_GIO,
};

test('2C.1 Validator dịch vụ: chuẩn hóa và chặn dữ liệu sai (422)', () => {
  const ok = v.validateDichVu({ ...DV_BODY, dvkdl_sovetoidatrongngay: '150' });
  assert.equal(ok.dvkdl_ten, 'Vé cáp treo');
  assert.equal(ok.dvkdl_sovetoidatrongngay, 150);
  assert.deepEqual(ok.kdv_ma, ['KDV000001']);
  assert.equal(ok.khung_gio.length, 1);
  assert.equal(ok.khung_gio[0].kgpvkdl_batdau, '08:00:00');

  const reject = (body) =>
    assert.throws(() => v.validateDichVu(body), (err) => err.status === 422 && err.code === 'VALIDATION_ERROR');

  reject({ ...DV_BODY, dvkdl_ten: '   ' });
  reject({ ...DV_BODY, dvkdl_sovetoidatrongngay: 0 });
  reject({ ...DV_BODY, dvkdl_sovetoidatrongngay: '2.5' });
  reject({ ...DV_BODY, kdv_ma: [] });
  reject({ ...DV_BODY, khung_gio: [] });
  reject({ ...DV_BODY, dmdvkdl_ma: '' });
});

test('2C.2 Validator điểm tham quan: chuẩn hóa và chặn dữ liệu sai (422)', () => {
  const ok = v.validateDiemThamQuan({ ...DTQ_BODY, dtq_sovetoidatrongngay: '90' });
  assert.equal(ok.dtq_sovetoidatrongngay, 90);
  assert.equal(ok.kdv_ma, 'KDV000001');
  assert.equal(ok.khung_gio.length, 1);

  const reject = (body) =>
    assert.throws(() => v.validateDiemThamQuan(body), (err) => err.status === 422 && err.code === 'VALIDATION_ERROR');

  reject({ ...DTQ_BODY, dtq_ten: '' });
  reject({ ...DTQ_BODY, dtq_sovetoidatrongngay: -5 });
  reject({ ...DTQ_BODY, ldtq_ma: '' });
  reject({ ...DTQ_BODY, khung_gio: [] });
});

test('2C.3 Validator giá: NUMERIC 2 chữ số thập phân, chặn số âm và ký tự lạ (422)', () => {
  const ok = v.validateGia({ dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPV000001', gia: '250000' });
  assert.equal(ok.gia, '250000.00');
  assert.equal(v.validateGia({ dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPV000001', gia: '99.5' }).gia, '99.50');
  assert.equal(v.validateGia({ dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPV000001', gtq_gia: '10' }).gia, '10.00');

  const reject = (body) =>
    assert.throws(() => v.validateGia(body), (err) => err.status === 422 && err.code === 'VALIDATION_ERROR');

  reject({ dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPV000001', gia: '-1' });
  reject({ dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPV000001', gia: '1.234' });
  reject({ dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPV000001', gia: 'abc' });
  reject({ kgpvkdl_ma: 'KGPV000001', gia: '10' });
});

test('2C.4 Validator tồn ngày: chặn khoảng > 90 ngày và ngày đảo ngược (422)', () => {
  const ok = v.validateTonNgay({
    dtv_ma: 'DTV000001',
    kgpvkdl_ma: 'KGPV000001',
    tu_ngay: '2026-01-01',
    den_ngay: '2026-01-31',
    soluongton: 50,
  });
  assert.equal(ok.soluongton, 50);
  assert.equal(ok.sovetoida, null);

  const reject = (body) =>
    assert.throws(() => v.validateTonNgay(body), (err) => err.status === 422 && err.code === 'VALIDATION_ERROR');

  reject({
    dtv_ma: 'DTV000001',
    kgpvkdl_ma: 'KGPV000001',
    tu_ngay: '2026-01-01',
    den_ngay: '2026-06-30',
    soluongton: 10,
  });
  reject({
    dtv_ma: 'DTV000001',
    kgpvkdl_ma: 'KGPV000001',
    tu_ngay: '2026-02-10',
    den_ngay: '2026-02-01',
    soluongton: 10,
  });
  reject({
    dtv_ma: 'DTV000001',
    kgpvkdl_ma: 'KGPV000001',
    tu_ngay: '01/02/2026',
    den_ngay: '2026-02-02',
    soluongton: 10,
  });
});

test('2C.5 Guard sở hữu: khu dịch vụ lạ 403, khung giờ ngừng phục vụ 422, ngành cha 422', async () => {
  const rows = [
    { kdv_ma: 'KDV000001' },
    { kgpvkdl_ma: 'KGPV000001', kgpvkdl_trangthai: false },
  ];
  await withPatches(
    [
      [
        db,
        'query',
        async (sql) =>
          sql.includes('khudichvu') ? { rows: [rows[0]] } : { rows: [rows[1]] },
      ],
    ],
    async () => {
    await assert.rejects(
      () => guard.assertKdvListOwnedByKdl(['KDV000001', 'KDV999999'], 'KDL000001'),
      (err) => err.status === 403 && err.code === 'FORBIDDEN'
    );
    await assert.rejects(
      () => guard.assertKhungGioListOwnedByKdl(['KGPV000001'], 'KDL000001'),
      (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
    );
  });

  await withPatches([[db, 'query', async () => ({ rows: [{ ndv_ma: 'NDV000001', so_con: 2 }] })]], async () => {
    await assert.rejects(
      () => guard.assertLeafNganhDichVu('NDV000001'),
      (err) => err.status === 422 && /ngành dịch vụ lá/.test(err.message)
    );
  });

  await withPatches([[db, 'query', async () => ({ rows: [{ ndv_ma: 'NDV000002', so_con: 0 }] })]], async () => {
    await guard.assertLeafNganhDichVu('NDV000002');
  });
});

test('2C.6 Cập nhật giá KHÔNG reset trạng thái duyệt (không ghi lịch sử CHUA_GUI_DUYET)', async () => {
  let statusWrites = 0;
  let priceArgs = null;
  await withPatches(
    [
      [dvModel, 'findDichVu', async () => ({ dvkdl_ma: 'DV000001' })],
      [dvPriceStock, 'existsKhungGioOfProduct', async () => true],
      [dvPriceStock, 'insertGia', async (ma, dtvMa, kgMa, gia) => {
        priceArgs = [ma, dtvMa, kgMa, gia];
        return { dtv_ma: dtvMa, dvkdl_ma: ma, kgpvkdl_ma: kgMa, gdvkdl_gia: gia };
      }],
      [dvModel, 'insertStatus', async () => {
        statusWrites += 1;
      }],
    ],
    async () => {
      const result = await dvService.addGia('KDL000001', 'DV000001', {
        dtv_ma: 'DTV000001',
        kgpvkdl_ma: 'KGPV000001',
        gia: '150000.00',
      });
      assert.equal(result.message, 'Đã thêm mức giá mới');
    }
  );
  assert.deepEqual(priceArgs, ['DV000001', 'DTV000001', 'KGPV000001', '150000.00']);
  assert.equal(statusWrites, 0);
});

test('2C.7 Tồn vé dịch vụ: chặn tồn > vé tối đa, mặc định vé tối đa theo sản phẩm', async () => {
  let upsertArgs = null;
  const patches = [
    [dvModel, 'findDichVu', async () => ({ dvkdl_ma: 'DV000001', dvkdl_sovetoidatrongngay: 50 })],
    [dvPriceStock, 'existsKhungGioOfProduct', async () => true],
    [dvPriceStock, 'upsertTonRange', async (ma, dtvMa, kgMa, dates, ton, toida) => {
      upsertArgs = { dates, ton, toida };
      return dates.map((d) => ({ dvkdlton_ngay: d }));
    }],
  ];
  const payload = {
    dtv_ma: 'DTV000001',
    kgpvkdl_ma: 'KGPV000001',
    tu_ngay: '2026-03-01',
    den_ngay: '2026-03-03',
    soluongton: 40,
  };

  await withPatches(patches, async () => {
    await assert.rejects(
      () => dvService.addTon('KDL000001', 'DV000001', { ...payload, soluongton: 60 }),
      (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
    );
    await assert.rejects(
      () => dvService.addTon('KDL000001', 'DV000001', { ...payload, soluongton: 10, sovetoida: 60 }),
      (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
    );
    const result = await dvService.addTon('KDL000001', 'DV000001', payload);
    assert.equal(result.so_ngay, 3);
  });
  assert.equal(upsertArgs.toida, 50);
  assert.equal(upsertArgs.ton, 40);
});

test('2C.8 Điểm tham quan: giá + tồn ngày dùng đúng cột dtqton_sovetoida, không reset duyệt', async () => {
  let statusWrites = 0;
  let upsertArgs = null;
  await withPatches(
    [
      [dtqModel, 'findDiemThamQuan', async () => ({ dtq_ma: 'DTQ000001', dtq_sovetoidatrongngay: 80 })],
      [dtqPriceStock, 'existsKhungGioOfProduct', async () => true],
      [dtqPriceStock, 'insertGia', async (ma, dtvMa, kgMa, gia) => ({ dtq_ma: ma, gtq_gia: gia })],
      [dtqPriceStock, 'upsertTonRange', async (ma, dtvMa, kgMa, dates, ton, toida) => {
        upsertArgs = { dates, ton, toida };
        return dates.map((d) => ({ dtqton_ngay: d }));
      }],
      [dtqModel, 'insertStatus', async () => {
        statusWrites += 1;
      }],
    ],
    async () => {
      await dtqService.addGia('KDL000001', 'DTQ000001', {
        dtv_ma: 'DTV000001',
        kgpvkdl_ma: 'KGPV000001',
        gia: '90000',
      });
      const result = await dtqService.addTon('KDL000001', 'DTQ000001', {
        dtv_ma: 'DTV000001',
        kgpvkdl_ma: 'KGPV000001',
        tu_ngay: '2026-04-01',
        den_ngay: '2026-04-02',
        soluongton: 30,
      });
      assert.equal(result.so_ngay, 2);
    }
  );
  assert.equal(statusWrites, 0);
  assert.equal(upsertArgs.toida, 80);
});

test('2C.9 Cô lập dữ liệu: kdl_ma chỉ lấy từ token cho dịch vụ & điểm tham quan', async () => {
  const calls = [];
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const token = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000042' }, env.JWT_SECRET);
  try {
    await withPatches(
      [
        [dvService, 'createDichVu', async (kdlMa) => {
          calls.push(['dv', kdlMa]);
          return { dvkdl_ma: 'DV000001' };
        }],
        [dtqService, 'createDiemThamQuan', async (kdlMa) => {
          calls.push(['dtq', kdlMa]);
          return { dtq_ma: 'DTQ000001' };
        }],
      ],
      async () => {
        const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
        const dvRes = await fetch(`${base}/kdl/dich-vu`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ ...DV_BODY, kdl_ma: 'KDL999999' }),
        });
        assert.equal(dvRes.status, 201);
        const dtqRes = await fetch(`${base}/kdl/diem-tham-quan`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ ...DTQ_BODY, kdl_ma: 'KDL999999' }),
        });
        assert.equal(dtqRes.status, 201);
      }
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  assert.deepEqual(calls, [
    ['dv', 'KDL000042'],
    ['dtq', 'KDL000042'],
  ]);
});

test('2C.10 Phân quyền: SAN/KH gọi API sản phẩm KDL bị chặn 403, chưa đăng nhập 401', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  try {
    const sanToken = jwt.sign({ role: 'SAN', stmdtdl_ma: 'SAN000001' }, env.JWT_SECRET);
    const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);
    for (const token of [sanToken, khToken]) {
      for (const path of ['/kdl/dich-vu', '/kdl/diem-tham-quan']) {
        const res = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${token}` } });
        assert.equal(res.status, 403);
      }
    }
    const anonymous = await fetch(`${base}/kdl/dich-vu`);
    assert.equal(anonymous.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
