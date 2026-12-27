process.env.NODE_ENV = 'test';

/**
 * Gói 6B - Dashboard thống kê KDL & Sàn: KPI, xu hướng, xếp hạng, cảnh báo chất lượng.
 * Mock tầng model (không dùng DB thật), 1 test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');

const kdlModel = require('../src/models/kdl/kdlStatsModel');
const sanModel = require('../src/models/san/sanStatsModel');
const kdlService = require('../src/services/kdl/kdlStatsService');
const sanService = require('../src/services/san/sanStatsService');
const { decodeEntitySlug } = require('../src/shared/utils/slugToken');

const KDL = 'KDL000001';
const SAN = 'SAN000001';

const expectError = (status, code) => (err) => {
  assert.equal(err.status, status);
  assert.equal(err.code, code);
  return true;
};

function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  return Promise.resolve()
    .then(fn)
    .finally(() => { for (const [obj, key, value] of originals) obj[key] = value; });
}

const patch = (obj, map) => Object.entries(map).map(([key, value]) => [obj, key, value]);

function kdlMocks(over = {}) {
  return patch(kdlModel, {
    kdlInfo: async () => ({ kdl_ma: KDL, kdl_ten: 'Làng Du lịch A', kdl_danhgia: '4.33', kdl_theodoi: '7' }),
    orderKpi: async () => ({
      tong_don: '4', hoan_thanh: '2', da_thanh_toan: '1', da_huy: '1',
      gmv: '1000000', goc: '1200000', phi_san: '120000', giam_kdl: '50000', giam_san: '30000', thuc_nhan: '880000',
    }),
    ratingDistribution: async () => [{ sao: 2, so_luong: 1 }, { sao: 5, so_luong: 2 }],
    ticketKpi: async () => ({ tong_ve: '10', da_checkin: '6' }),
    outstanding: async () => ({ phi_chua_tat_toan: '45000', tro_gia_cho_nhan: '70000' }),
    trend: async () => [
      { ky: '2026-12-01', so_don: '2', gmv: '600000', phi_san: '72000' },
      { ky: '2026-12-02', so_don: '1', gmv: '400000', phi_san: '48000' },
    ],
    topProducts: async (_kdl, _tu, _den, loai) => [
      { ma: loai === 'dich-vu' ? 'DV000001' : 'DTQ000001', ten: loai === 'dich-vu' ? 'Dịch vụ A' : 'Điểm B', luot_thich: '5', luot_mua: '9', doanh_thu: '300000.50', so_ve: '3', sao: '4.50' },
    ],
    weakProducts: async () => [
      { loai: 'dich-vu', ma: 'DV000009', ten: 'Dịch vụ yếu', so_danh_gia: '4', sao: '2.25' },
    ],
    ...over,
  });
}

function sanMocks(over = {}) {
  return patch(sanModel, {
    kpi: async () => ({ so_don: '3', gmv: '2000000', hoa_hong: '240000', tro_gia_san: '60000' }),
    settlement: async () => ({ da_thu: '100000', cong_no: '140000', tro_gia_da_quyet_toan: '40000', tro_gia_cho_quyet_toan: '20000' }),
    counts: async () => ({ so_kdl: '4', so_kh: '12', so_dv: '5', so_dtq: '6' }),
    trend: async () => [{ ky: '2026-11-01', so_don: '1', gmv: '500000', hoa_hong: '60000' }],
    topKdl: async () => [{ kdl_ma: KDL, kdl_ten: 'Làng Du lịch A', kdl_danhgia: '4.10', kdl_theodoi: '8', doanh_thu: '1500000', hoa_hong: '180000', so_don: '2' }],
    topProducts: async (_tu, _den, kind) => [
      { ma: kind === 'dichvu' ? 'DV000001' : 'DTQ000001', ten: kind === 'dichvu' ? 'Dịch vụ A' : 'Điểm B', luot_thich: '3', doanh_thu: '900000', so_ve: '4', sao: '4.00' },
    ],
    kdlHealth: async () => [
      { kdl_ma: KDL, kdl_ten: 'Làng Du lịch A', kdl_danhgia: '2.50', so_su_co: '2', so_huy: '4', so_don: '10' },
      { kdl_ma: 'KDL000002', kdl_ten: 'Làng Du lịch B', kdl_danhgia: '4.60', so_su_co: '0', so_huy: '0', so_don: '5' },
    ],
    productHealth: async () => [{ loai: 'diem-tham-quan', ma: 'DTQ000009', ten: 'Điểm yếu', so_danh_gia: '3', sao: '1.67' }],
    ...over,
  });
}

const flatKeys = (value) => JSON.stringify(value);

test('6B.1 KDL: KPI đơn/tiền/vé/sao + phí chưa tất toán, slug không lộ *_ma', async () => {
  await withPatches(kdlMocks(), async () => {
    const res = await kdlService.dashboard(KDL, { nhom_theo: 'ngay' });
    assert.deepEqual(res.bo_loc, { tu_ngay: null, den_ngay: null, nhom_theo: 'ngay' });
    assert.equal(res.kpi.don.tong, 4);
    assert.equal(res.kpi.don.da_huy, 1);
    assert.equal(res.kpi.tien.gmv, 1000000);
    assert.equal(res.kpi.tien.thuc_nhan, 880000);
    assert.equal(res.kpi.tien.phi_san, 120000);
    assert.equal(res.kpi.ve.tong, 10);
    assert.equal(res.kpi.ve.ty_le_checkin, 60);
    assert.equal(res.kpi.danh_gia.diem, 4.33);
    assert.deepEqual(res.kpi.danh_gia.phan_bo.map((r) => r.so_luong), [0, 1, 0, 0, 2]);
    assert.equal(res.kpi.phi_san_chua_tat_toan, 45000);
    assert.equal(res.kpi.tro_gia_cho_nhan, 70000);
    assert.equal(decodeEntitySlug(res.kdl.kdl_slug), KDL);
    assert.ok(!flatKeys(res).includes(KDL), 'không được lộ mã KDL thô');
  });
});

test('6B.2 KDL: từ chối ngày sai định dạng, khoảng ngày ngược và nhóm_theo lạ (422)', async () => {
  await withPatches(kdlMocks(), async () => {
    await assert.rejects(() => kdlService.dashboard(KDL, { tu_ngay: '2026-13-01' }), expectError(422, 'VALIDATION_ERROR'));
    await assert.rejects(() => kdlService.dashboard(KDL, { den_ngay: '31/12/2026' }), expectError(422, 'VALIDATION_ERROR'));
    await assert.rejects(
      () => kdlService.dashboard(KDL, { tu_ngay: '2026-12-31', den_ngay: '2026-12-01' }),
      expectError(422, 'VALIDATION_ERROR')
    );
    await assert.rejects(() => kdlService.dashboard(KDL, { nhom_theo: 'tuan' }), expectError(422, 'VALIDATION_ERROR'));
  });
});

test('6B.3 KDL: xu hướng có nhãn kỳ, top DV/DTQ trả slug riêng và không lộ khóa *_ma', async () => {
  await withPatches(kdlMocks(), async () => {
    const res = await kdlService.dashboard(KDL, { nhom_theo: 'thang' });
    assert.equal(res.xu_huong.length, 2);
    assert.equal(res.xu_huong[0].nhan, '12/2026');
    assert.equal(res.xu_huong[0].gmv, 600000);

    const dv = res.top_dich_vu[0];
    const dtq = res.top_diem_tham_quan[0];
    assert.equal(decodeEntitySlug(dv.dvkdl_slug), 'DV000001');
    assert.equal(decodeEntitySlug(dtq.dtq_slug), 'DTQ000001');
    assert.equal(dv.doanh_thu, 300000.5);
    assert.ok(Object.keys(dv).every((k) => !k.endsWith('_ma')));
    assert.ok(Object.keys(res).every((k) => !k.endsWith('_ma')));
  });
});

test('6B.4 KDL: danh sách cần cải thiện dùng đúng khóa slug theo loại', async () => {
  await withPatches(kdlMocks(), async () => {
    const res = await kdlService.dashboard(KDL, {});
    const item = res.can_cai_thien[0];
    assert.equal(item.loai, 'dich-vu');
    assert.equal(decodeEntitySlug(item.dvkdl_slug), 'DV000009');
    assert.equal(item.sao, 2.25);
    assert.equal(item.so_danh_gia, 4);
    assert.equal(item.dtq_slug, undefined);
  });
});

test('6B.5 Sàn: KPI GMV/hoa hồng/công nợ/trợ giá và bộ đếm đối tác', async () => {
  await withPatches(sanMocks(), async () => {
    const res = await sanService.dashboard({ tu_ngay: '2026-01-01', den_ngay: '2026-12-31', nhom_theo: 'thang' });
    assert.equal(res.kpi.gmv, 2000000);
    assert.equal(res.kpi.hoa_hong, 240000);
    assert.equal(res.kpi.da_thu, 100000);
    assert.equal(res.kpi.cong_no, 140000);
    assert.equal(res.kpi.tro_gia_da_quyet_toan, 40000);
    assert.equal(res.kpi.tro_gia_cho_quyet_toan, 20000);
    assert.equal(res.kpi.so_kdl, 4);
    assert.equal(res.kpi.so_dv, 5);
    assert.equal(res.xu_huong[0].nhan, '11/2026');
    assert.equal(decodeEntitySlug(res.top_kdl[0].kdl_slug), KDL);
    assert.ok(!flatKeys(res).includes('KDL000002'));
  });
});

test('6B.6 Sàn: cảnh báo chất lượng gom đúng lý do (sao thấp, sự cố, tỷ lệ hủy)', async () => {
  await withPatches(sanMocks(), async () => {
    const res = await sanService.dashboard({});
    assert.equal(res.canh_bao.length, 1);
    const row = res.canh_bao[0];
    assert.equal(decodeEntitySlug(row.kdl_slug), KDL);
    assert.equal(row.ly_do.length, 3);
    assert.equal(row.ty_le_huy, 40);
    assert.equal(row.so_su_co, 2);
    assert.ok(row.ly_do[0].includes('2.50'));
  });
});

test('6B.7 Sàn: sản phẩm yếu trả đúng khóa slug theo loại + số đánh giá', async () => {
  await withPatches(sanMocks(), async () => {
    const res = await sanService.dashboard({});
    const item = res.san_pham_yeu[0];
    assert.equal(item.loai, 'diem-tham-quan');
    assert.equal(decodeEntitySlug(item.dtq_slug), 'DTQ000009');
    assert.equal(item.sao, 1.67);
    assert.equal(item.so_danh_gia, 3);
  });
});

test('6B.8 HTTP: /thong-ke chặn 401/403, trả 200 đúng vai trò và 422 khi lọc sai', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: KDL }, env.JWT_SECRET);
  const sanToken = jwt.sign({ role: 'SAN', stmdtdl_ma: SAN }, env.JWT_SECRET);
  const headers = (value) => ({ Authorization: `Bearer ${value}` });

  try {
    await withPatches([...kdlMocks(), ...sanMocks()], async () => {
      assert.equal((await fetch(`${base}/kdl/thong-ke`)).status, 401);
      assert.equal((await fetch(`${base}/kdl/thong-ke`, { headers: headers(sanToken) })).status, 403);
      assert.equal((await fetch(`${base}/san/thong-ke`, { headers: headers(kdlToken) })).status, 403);

      const kdlOk = await fetch(`${base}/kdl/thong-ke?nhom_theo=quy`, { headers: headers(kdlToken) });
      assert.equal(kdlOk.status, 200);
      const kdlBody = await kdlOk.json();
      assert.equal(kdlBody.data.kpi.don.tong, 4);
      assert.equal(kdlBody.data.xu_huong[0].nhan, 'Q4/2026');

      const sanOk = await fetch(`${base}/san/thong-ke`, { headers: headers(sanToken) });
      assert.equal(sanOk.status, 200);
      const sanBody = await sanOk.json();
      assert.equal(sanBody.data.canh_bao.length, 1);

      const bad = await fetch(`${base}/kdl/thong-ke?tu_ngay=2026-02-31`, { headers: headers(kdlToken) });
      assert.equal(bad.status, 422);
      const badBody = await bad.json();
      assert.equal(badBody.code, 'VALIDATION_ERROR');
    });
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
});
