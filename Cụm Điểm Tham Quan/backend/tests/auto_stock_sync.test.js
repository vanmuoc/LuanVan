process.env.NODE_ENV = 'test';

/**
 * NC-06 — Mặc định số lượng tồn = số lượng tối đa khi thêm khung giờ / đối tượng vé mới,
 * và cập nhật tồn từ thời điểm sửa về sau khi KDL sửa số lượng tối đa (giữ nguyên tồn cũ).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const guard = require('../src/shared/services/ownershipGuard');
const dvAuto = require('../src/models/common/dvAutoStockModel');
const dtqAuto = require('../src/models/common/dtqAutoStockModel');
const dvModel = require('../src/models/kdl/dichVuKdlModel');
const dtqModel = require('../src/models/kdl/diemThamQuanModel');
const shiftModel = require('../src/models/kdl/kdlProductShiftModel');
const dvPriceStock = require('../src/models/kdl/dichVuPriceStockModel');
const dtqPriceStock = require('../src/models/kdl/dtqPriceStockModel');
const publicDetailModel = require('../src/models/common/publicDetailModel');
const publicExploreModel = require('../src/models/common/publicExploreModel');
const publicDtqExploreModel = require('../src/models/common/publicDtqExploreModel');
const itineraryProductModel = require('../src/models/kh/itineraryProductModel');
const checkoutLockModel = require('../src/models/kh/checkoutLockModel');
const checkoutGuard = require('../src/services/kh/checkoutGuardHelper');
const itemService = require('../src/services/kh/lichTrinhItemService');
const dvService = require('../src/services/kdl/dichVuKdlService');
const dtqService = require('../src/services/kdl/diemThamQuanService');
const autoStockService = require('../src/services/kdl/productAutoStockService');
const { validateSoVeToiDa } = require('../src/validators/kdl/kdlProductValidator');

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

function fakeClient(captured = []) {
  return {
    query: async (sql, params) => {
      captured.push({ sql, params });
      return { rows: [], rowCount: 0 };
    },
    release: () => {},
  };
}

test('AutoStock.1 Validator validateSoVeToiDa: nhận đủ tên trường, chặn <= 0 / số lẻ / rỗng (422)', () => {
  assert.deepEqual(validateSoVeToiDa({ sovetoida: '250' }), { sovetoida: 250 });
  assert.deepEqual(validateSoVeToiDa({ dvkdl_sovetoidatrongngay: 180 }), { sovetoida: 180 });
  assert.deepEqual(validateSoVeToiDa({ dtq_sovetoidatrongngay: '95' }), { sovetoida: 95 });

  const reject = (body) =>
    assert.throws(() => validateSoVeToiDa(body), (err) => err.status === 422 && err.code === 'VALIDATION_ERROR');
  reject({});
  reject({ sovetoida: 0 });
  reject({ sovetoida: -10 });
  reject({ sovetoida: '12.5' });
  reject({ sovetoida: 'abc' });
});

test('AutoStock.2 Thêm đối tượng vé / đặt giá: tự khởi tạo tồn = số tối đa (ON CONFLICT DO NOTHING, không đè tồn đang bán)', async () => {
  const dvCalls = [];
  const dtqCalls = [];

  await withPatches(
    [[db, 'query', async (sql, params) => {
      dvCalls.push({ sql, params });
      return { rows: [{ dtv_ma: 'DTV01', dvkdl_ma: 'DV01', kgpvkdl_ma: 'KG01', gdvkdl_gia: '120000.00' }], rowCount: 1 };
    }]],
    () => dvPriceStock.insertGia('DV01', 'DTV01', 'KG01', '120000.00')
  );
  assert.equal(dvCalls.length, 2);
  assert.match(dvCalls[0].sql, /INSERT INTO gia_dvkdl/);
  assert.match(dvCalls[1].sql, /INSERT INTO dvkdl_tonngay/);
  assert.match(dvCalls[1].sql, /dv\.dvkdl_sovetoidatrongngay,\s*dv\.dvkdl_sovetoidatrongngay/);
  assert.match(dvCalls[1].sql, /ON CONFLICT \(dtv_ma, dvkdl_ma, kgpvkdl_ma, dvkdlton_ngay\) DO NOTHING/);
  assert.deepEqual(dvCalls[1].params, ['DV01', 'DTV01', 'KG01', 90]);

  await withPatches(
    [[db, 'query', async (sql, params) => {
      dtqCalls.push({ sql, params });
      return { rows: [{ dtv_ma: 'DTV01', dtq_ma: 'DTQ01', kgpvkdl_ma: 'KG01', gtq_gia: '80000.00' }], rowCount: 1 };
    }]],
    () => dtqPriceStock.insertGia('DTQ01', 'DTV01', 'KG01', '80000.00')
  );
  assert.equal(dtqCalls.length, 2);
  assert.match(dtqCalls[0].sql, /INSERT INTO giathamquan/);
  assert.match(dtqCalls[1].sql, /INSERT INTO dtq_tonngay/);
  assert.match(dtqCalls[1].sql, /dtq\.dtq_sovetoidatrongngay,\s*dtq\.dtq_sovetoidatrongngay/);
  assert.match(dtqCalls[1].sql, /ON CONFLICT \(dtq_ma, dtv_ma, kgpvkdl_ma, dtqton_ngay\) DO NOTHING/);
});

test('AutoStock.3 Đồng bộ khung giờ riêng cho DV & ĐTQ: seedOwnerStock tự phủ tồn = số tối đa cho các đối tượng vé của sản phẩm', async () => {
  const dvSqls = [];
  const dtqSqls = [];
  await shiftModel.seedOwnerStock('dv', 'DV000001', 90, fakeClient(dvSqls));
  await shiftModel.seedOwnerStock('dtq', 'DTQ000001', 90, fakeClient(dtqSqls));

  assert.equal(dvSqls.length, 1);
  assert.match(dvSqls[0].sql, /INSERT INTO dvkdl_tonngay/);
  assert.match(dvSqls[0].sql, /JOIN khunggiophucvu k ON k\.dvkdl_ma = dv\.dvkdl_ma/);
  assert.match(dvSqls[0].sql, /dv\.dvkdl_sovetoidatrongngay,\s*dv\.dvkdl_sovetoidatrongngay/);
  assert.match(dvSqls[0].sql, /ON CONFLICT \(dtv_ma, dvkdl_ma, kgpvkdl_ma, dvkdlton_ngay\) DO NOTHING/);

  assert.equal(dtqSqls.length, 1);
  assert.match(dtqSqls[0].sql, /INSERT INTO dtq_tonngay/);
  assert.match(dtqSqls[0].sql, /JOIN khunggiophucvu k ON k\.dtq_ma = dtq\.dtq_ma/);
  assert.match(dtqSqls[0].sql, /dtq\.dtq_sovetoidatrongngay,\s*dtq\.dtq_sovetoidatrongngay/);
  assert.match(dtqSqls[0].sql, /ON CONFLICT \(dtq_ma, dtv_ma, kgpvkdl_ma, dtqton_ngay\) DO NOTHING/);
});

test('AutoStock.4 Sửa Số vé tối đa (updateMaxStock): cập nhật tồn từ thời điểm sửa về sau, giữ nguyên tồn cũ & giữ nguyên DA_DUYET', async () => {
  const calls = [];
  let statusWrites = 0;

  await withPatches(
    [
      [db, 'connect', async () => fakeClient()],
      [dvModel, 'findDichVu', async () => ({ dvkdl_ma: 'DV000001', dvkdl_sovetoidatrongngay: 100, ttduyet_ma: 'DA_DUYET' })],
      [dvModel, 'insertStatus', async () => { statusWrites += 1; }],
      [dvAuto, 'updateMaxColumn', async (ma, max) => { calls.push(['updateMax', ma, max]); }],
      [dvAuto, 'resetFutureStockToMax', async (ma, max) => { calls.push(['resetFuture', ma, max]); }],
      [dvAuto, 'seedShiftsWindow', async (ma, days) => { calls.push(['seedWindow', ma, days]); }],
    ],
    async () => {
      const updated = await autoStockService.updateMaxStock('dv', 'KDL000001', 'DV000001', 250, dvModel);
      assert.equal(updated.dvkdl_sovetoidatrongngay, 250);
      assert.equal(updated.ttduyet_ma, 'DA_DUYET');
    }
  );
  assert.equal(statusWrites, 0);
  assert.deepEqual(calls, [
    ['updateMax', 'DV000001', 250],
    ['resetFuture', 'DV000001', 250],
    ['seedWindow', 'DV000001', 90],
  ]);

  // Nếu giá trị gửi lên trùng giá trị hiện tại thì KHÔNG reset các dòng tồn đang bán
  const sameCalls = [];
  await withPatches(
    [
      [db, 'connect', async () => fakeClient()],
      [dtqModel, 'findDiemThamQuan', async () => ({ dtq_ma: 'DTQ000001', dtq_sovetoidatrongngay: 120, ttduyet_ma: 'DA_DUYET' })],
      [dtqAuto, 'updateMaxColumn', async (ma, max) => { sameCalls.push(['updateMax', ma, max]); }],
      [dtqAuto, 'resetFutureStockToMax', async (ma, max) => { sameCalls.push(['resetFuture', ma, max]); }],
      [dtqAuto, 'seedShiftsWindow', async (ma, days) => { sameCalls.push(['seedWindow', ma, days]); }],
    ],
    async () => {
      await autoStockService.updateMaxStock('dtq', 'KDL000001', 'DTQ000001', 120, dtqModel);
    }
  );
  assert.deepEqual(sameCalls, [
    ['updateMax', 'DTQ000001', 120],
    ['seedWindow', 'DTQ000001', 90],
  ]);
});

test('AutoStock.5 Cập nhật tổng sản phẩm (PUT /:ma): chỉ sửa mô tả KHÔNG reset tồn; có đổi số tối đa MỚI reset tồn tương lai', async () => {
  let resetCalls = [];
  const basePayload = {
    dvkdl_ten: 'Vé cáp treo mới',
    dvkdl_mota: 'Mô tả đã sửa',
    dvkdl_sovetoidatrongngay: 100,
    dmdvkdl_ma: 'DMDV01',
    ldvkql_ma: null,
    ndv_ma: 'NDV01',
    kdv_ma: ['KDV01'],
    khung_gio: [
      { kgpvkdl_ma: 'KG01', kgpvkdl_ten: 'Ca sáng', kgpvkdl_batdau: '08:00:00', kgpvkdl_ketthuc: '12:00:00', kgpvkdl_trangthai: true },
    ],
  };
  const commonPatches = () => [
    [db, 'connect', async () => fakeClient()],
    [guard, 'assertDanhMucDvOwnedByKdl', async () => {}],
    [guard, 'assertLeafNganhDichVu', async () => {}],
    [guard, 'assertKdvListOwnedByKdl', async () => {}],
    [dvModel, 'findDichVu', async () => ({ dvkdl_ma: 'DV01', dvkdl_ten: 'Vé cáp treo', dvkdl_sovetoidatrongngay: 100 })],
    [dvModel, 'updateDichVu', async () => ({ dvkdl_ma: 'DV01' })],
    [dvModel, 'replaceKdv', async () => {}],
    [dvModel, 'insertStatus', async () => {}],
    [dvModel, 'listKdvIds', async () => []],
    [dvModel, 'listKhungGio', async () => []],
    [shiftModel, 'listOwnerShifts', async () => [
      { kgpvkdl_ma: 'KG01', kgpvkdl_ten: 'Ca sáng', kgpvkdl_batdau: '08:00:00', kgpvkdl_ketthuc: '12:00:00', kgpvkdl_trangthai: true, da_phat_sinh_lich_trinh: false },
    ]],
    [shiftModel, 'updateByMa', async () => ({ kgpvkdl_ma: 'KG01' })],
    [shiftModel, 'seedOwnerStock', async () => 0],
    [dvPriceStock, 'listAnh', async () => []],
    [dvPriceStock, 'listVideo', async () => []],
    [dvPriceStock, 'listGiaMoiNhat', async () => []],
    [dvAuto, 'resetFutureStockToMax', async (ma, max) => { resetCalls.push([ma, max]); }],
    [dvAuto, 'seedShiftsWindow', async () => {}],
  ];

  // 1. Giữ nguyên sovetoidatrongngay = 100 -> không reset tồn đang bán
  await withPatches(commonPatches(), () => dvService.updateDichVu('KDL01', 'DV01', basePayload));
  assert.deepEqual(resetCalls, []);

  // 2. Đổi sovetoidatrongngay từ 100 -> 180 -> reset tồn tương lai về 180
  resetCalls = [];
  await withPatches(commonPatches(), () =>
    dvService.updateDichVu('KDL01', 'DV01', { ...basePayload, dvkdl_sovetoidatrongngay: 180 })
  );
  assert.deepEqual(resetCalls, [['DV01', 180]]);
});

test('AutoStock.6 SQL ranh giới thời gian (2A & 3A): chỉ cập nhật ca chưa kết thúc hôm nay + ngày > hôm nay, giữ nguyên tồn cũ', async () => {
  const sqls = [];
  const client = fakeClient(sqls);
  await dvAuto.resetFutureStockToMax('DV01', 300, client);
  await dtqAuto.resetFutureStockToMax('DTQ01', 150, client);

  assert.equal(sqls.length, 2);
  // DV: cập nhật cả dvkdlton_sovetoidatrongngay = $2 và dvkdlton_soluongton = $2
  assert.match(sqls[0].sql, /SET dvkdlton_sovetoidatrongngay = \$2,\s*dvkdlton_soluongton = \$2/);
  assert.match(sqls[0].sql, /t\.dvkdlton_ngay > \(NOW\(\) AT TIME ZONE 'Asia\/Ho_Chi_Minh'\)::date/);
  assert.match(sqls[0].sql, /t\.dvkdlton_ngay = \(NOW\(\) AT TIME ZONE 'Asia\/Ho_Chi_Minh'\)::date\s+AND k\.kgpvkdl_ketthuc > \(NOW\(\) AT TIME ZONE 'Asia\/Ho_Chi_Minh'\)::time/);
  assert.deepEqual(sqls[0].params, ['DV01', 300]);

  // DTQ: dùng đúng tên cột bất đối xứng dtqton_sovetoida
  assert.match(sqls[1].sql, /SET dtqton_sovetoida = \$2,\s*dtqton_soluongton = \$2/);
  assert.match(sqls[1].sql, /t\.dtqton_ngay > \(NOW\(\) AT TIME ZONE 'Asia\/Ho_Chi_Minh'\)::date/);
  assert.match(sqls[1].sql, /k\.kgpvkdl_ketthuc > \(NOW\(\) AT TIME ZONE 'Asia\/Ho_Chi_Minh'\)::time/);
  assert.deepEqual(sqls[1].params, ['DTQ01', 150]);
});

test('AutoStock.7 Lazy Auto-Init trên listTon, chi tiết công khai 14 ngày và bộ lọc ngày trang Khám phá', async () => {
  const sqls = [];
  const client = fakeClient(sqls);
  await dvPriceStock.listTon('DV01', '2027-05-01', '2027-05-14', client);
  await publicDetailModel.findDichVu('DV01', client);
  await publicDetailModel.findDiemThamQuan('DTQ01', client);

  assert.match(sqls[0].sql, /INSERT INTO dvkdl_tonngay/);
  assert.match(sqls[0].sql, /GREATEST\(\$2::date/);
  assert.match(sqls[1].sql, /FROM dvkdl_tonngay t/);
  // Chi tiết công khai là 1 câu SELECT thuần kết hợp UNION ALL tồn vật lý + tồn mặc định sovetoidatrongngay
  assert.equal(sqls.length, 4);
  assert.match(sqls[2].sql, /dv\.dvkdl_sovetoidatrongngay AS soluongton/);
  assert.match(sqls[2].sql, /NOT EXISTS \(SELECT 1 FROM dvkdl_tonngay t2/);
  assert.match(sqls[3].sql, /dtq\.dtq_sovetoidatrongngay AS soluongton/);
  assert.match(sqls[3].sql, /NOT EXISTS \(SELECT 1 FROM dtq_tonngay t2/);

  const exploreSqls = [];
  await withPatches(
    [[db, 'query', async (sql) => { exploreSqls.push(sql); return { rows: [] }; }]],
    async () => {
      await publicExploreModel.listDichVu({ ngay: '2027-08-15' }, 10, 0);
      await publicDtqExploreModel.listDiemThamQuan({ ngay: '2027-08-15' }, 10, 0);
    }
  );
  assert.match(exploreSqls[0], /dv\.dvkdl_sovetoidatrongngay > 0/);
  assert.match(exploreSqls[0], /NOT EXISTS \(SELECT 1 FROM dvkdl_tonngay t0/);
  assert.match(exploreSqls[1], /dtq\.dtq_sovetoidatrongngay > 0/);
  assert.match(exploreSqls[1], /NOT EXISTS \(SELECT 1 FROM dtq_tonngay t0/);
});

test('AutoStock.8 Lazy Auto-Init khi Khách thêm Lịch trình & Đặt đơn ở ngày xa > 90 ngày', async () => {
  let stockReads = 0;
  let ensured = null;
  await withPatches(
    [
      [itineraryProductModel, 'findDichVuContext', async () => ({
        dvkdl_ma: 'DV01', dvkdl_ten: 'Vé suối khoáng', ndv_ma: 'NDV01',
        kdl_ma: 'KDL01', kdl_ten: 'KDL Suối Khoáng', ttduyet_ma: 'DA_DUYET',
      })],
      [itineraryProductModel, 'findDichVuRate', async () => ({
        kgpvkdl_ma: 'KG01', kgpvkdl_ten: 'Ca sáng',
        kgpvkdl_batdau: '07:30:00', kgpvkdl_ketthuc: '11:30:00',
        kgpvkdl_trangthai: true, trong_ca: true, ngay: '2027-09-20',
        trong_tuong_lai: true, gia: '200000.00', pcks_phantram: '10.00',
      })],
      [itineraryProductModel, 'findDichVuStock', async () => {
        stockReads += 1;
        return stockReads === 1 ? null : { soluongton: 150 };
      }],
      [itineraryProductModel, 'ensureDichVuStock', async (ma, dtv, kg, ngay) => {
        ensured = [ma, dtv, kg, ngay];
      }],
    ],
    async () => {
      const built = await itemService.buildItem('dich-vu', 'DV01', {
        dtv_ma: 'DTV01', kgpvkdl_ma: 'KG01',
        thoidiemdukien: '2027-09-20T02:00:00.000Z', soluong: 4,
      }, fakeClient());
      assert.equal(built.soluong, 4);
      assert.equal(built.dongia, '220000.00');
    }
  );
  assert.equal(stockReads, 2);
  assert.deepEqual(ensured, ['DV01', 'DTV01', 'KG01', '2027-09-20']);

  // Checkout lockStock: tự khởi tạo khi dòng tồn ngày xa chưa có, rồi khóa FOR UPDATE
  let lockCalls = 0;
  let ensuredCheckout = null;
  await withPatches(
    [
      [checkoutLockModel, 'lockDtqStock', async () => {
        lockCalls += 1;
        return lockCalls === 1 ? null : { dtqton_soluongton: 80 };
      }],
      [dtqAuto, 'ensureSingle', async (ma, dtv, kg, ngay) => {
        ensuredCheckout = [ma, dtv, kg, ngay];
      }],
    ],
    async () => {
      const res = await checkoutGuard.lockStock(
        [{ loai: 'diem-tham-quan', ma: 'DTQ01', ten: 'Thác Nước', dtv_ma: 'DTV01', kgpvkdl_ma: 'KG02', ngay: '2027-10-05', soluong: 3 }],
        fakeClient()
      );
      assert.equal(res.dtq.size, 1);
    }
  );
  assert.equal(lockCalls, 2);
  assert.deepEqual(ensuredCheckout, ['DTQ01', 'DTV01', 'KG02', '2027-10-05']);
});

test('AutoStock.9 HTTP PUT /:base/:ma/so-ve-toi-da: cô lập kdl_ma từ JWT, chặn vai trò lạ (403) và dữ liệu sai (422)', async () => {
  const calls = [];
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000077' }, env.JWT_SECRET);
  const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);
  try {
    await withPatches(
      [
        [dvService, 'updateSoVeToiDa', async (kdlMa, ma, sovetoida) => { calls.push(['dv', kdlMa, ma, sovetoida]); }],
        [dvService, 'getDichVu', async () => ({ dvkdl_ma: 'DV01', dvkdl_sovetoidatrongngay: 320, ttduyet_ma: 'DA_DUYET' })],
        [dtqService, 'updateSoVeToiDa', async (kdlMa, ma, sovetoida) => { calls.push(['dtq', kdlMa, ma, sovetoida]); }],
        [dtqService, 'getDiemThamQuan', async () => ({ dtq_ma: 'DTQ01', dtq_sovetoidatrongngay: 140, ttduyet_ma: 'DA_DUYET' })],
      ],
      async () => {
        const headers = { Authorization: `Bearer ${kdlToken}`, 'Content-Type': 'application/json' };
        const r1 = await fetch(`${base}/kdl/dich-vu/DV01/so-ve-toi-da`, {
          method: 'PUT', headers, body: JSON.stringify({ sovetoida: 320, kdl_ma: 'KDL_GIA_MAO' }),
        });
        assert.equal(r1.status, 200);
        assert.equal((await r1.json()).data.dvkdl_sovetoidatrongngay, 320);

        const r2 = await fetch(`${base}/kdl/diem-tham-quan/DTQ01/so-ve-toi-da`, {
          method: 'PUT', headers, body: JSON.stringify({ sovetoida: 140 }),
        });
        assert.equal(r2.status, 200);

        const bad = await fetch(`${base}/kdl/dich-vu/DV01/so-ve-toi-da`, {
          method: 'PUT', headers, body: JSON.stringify({ sovetoida: 0 }),
        });
        assert.equal(bad.status, 422);

        const forbidden = await fetch(`${base}/kdl/dich-vu/DV01/so-ve-toi-da`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${khToken}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ sovetoida: 50 }),
        });
        assert.equal(forbidden.status, 403);
      }
    );
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
  assert.deepEqual(calls, [
    ['dv', 'KDL000077', 'DV01', 320],
    ['dtq', 'KDL000077', 'DTQ01', 140],
  ]);
});
