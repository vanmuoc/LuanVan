process.env.NODE_ENV = 'test';

/**
 * Gói 2A — Danh mục gốc Sàn & Cây ngành dịch vụ / chiết khấu.
 * Chỉ mock tầng model (không cần DB) cho các nhánh nghiệp vụ thuần;
 * phần phân quyền chạy HTTP thật qua Express app.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const baseModel = require('../src/models/san/sanBaseCatalogModel');
const nganhModel = require('../src/models/san/sanNganhChietKhauModel');
const feeModel = require('../src/models/san/sanNganhChietKhauFeeModel');
const notifyService = require('../src/services/san/sanChietKhauNotifyService');
const tx = require('../src/shared/utils/tx');
const baseService = require('../src/services/san/sanBaseCatalogService');
const nganhService = require('../src/services/san/sanNganhChietKhauService');
const { validateChietKhau, validateNganHang } = require('../src/validators/san/sanCatalogValidator');

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

test('2A.1 Validator: % chiết khấu ngoài [0,100] bị chặn 422, hợp lệ chuẩn hóa 2 chữ số', () => {
  for (const bad of [-1, 101, '100.01', 'abc', '']) {
    assert.throws(() => validateChietKhau({ pcks_phantram: bad }), (err) => err.status === 422);
  }
  assert.equal(validateChietKhau({ pcks_phantram: '12.5' }).pcks_phantram, '12.50');
  assert.equal(validateChietKhau({ pcks_phantram: 0 }).pcks_phantram, '0.00');
  assert.equal(validateChietKhau({ pcks_phantram: '100' }).pcks_phantram, '100.00');
});

test('2A.2 Validator: mã BIN ngân hàng chỉ nhận 4..10 chữ số, rỗng thành NULL', () => {
  assert.throws(() => validateNganHang({ nhg_ten: 'Vietcombank', nhg_bin: 'abc' }), (e) => e.status === 422);
  assert.throws(() => validateNganHang({ nhg_ten: 'Vietcombank', nhg_bin: '123' }), (e) => e.status === 422);
  const ok = validateNganHang({ nhg_ten: 'Vietcombank', nhg_bin: '970436', nhg_logo: '' });
  assert.equal(ok.nhg_bin, '970436');
  assert.equal(ok.nhg_logo, null);
  assert.equal(validateNganHang({ nhg_ten: 'Vietcombank' }).nhg_bin, null);
});

test('2A.3 Chặn gán chiết khấu cho ngành cha đang có ngành con (422)', async () => {
  await withPatches(
    [
      [nganhModel, 'findNganh', async () => ({ ndv_ma: 'NDV000001', ndv_ten: 'Ăn uống' })],
      [nganhModel, 'countChildren', async () => 2],
    ],
    async () => {
      await assert.rejects(
        () => nganhService.addChietKhau('NDV000001', '10.00', 'SAN000001'),
        (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
      );
    }
  );
});

test('2A.4 Chặn vòng lặp cây: ngành cha trùng chính nó hoặc là hậu duệ (422)', async () => {
  const node = { ndv_ma: 'NDV000001', ndv_ten: 'Gốc' };
  await withPatches(
    [
      [nganhModel, 'findNganh', async () => node],
      [nganhModel, 'listDescendants', async () => ['NDV000002', 'NDV000003']],
      [nganhModel, 'findNganhByTen', async () => null],
    ],
    async () => {
      await assert.rejects(
        () => nganhService.update('NDV000001', { ndv_ten: 'Gốc', ndv_ma_cha: 'NDV000001' }),
        (err) => err.status === 422
      );
      await assert.rejects(
        () => nganhService.update('NDV000001', { ndv_ten: 'Gốc', ndv_ma_cha: 'NDV000002' }),
        (err) => err.status === 422
      );
    }
  );
});

test('2A.5 Chặn thêm ngành con dưới ngành đang có biểu phí/sản phẩm (409 CONFLICT)', async () => {
  await withPatches(
    [
      [nganhModel, 'findNganhByTen', async () => null],
      [nganhModel, 'findNganh', async () => ({ ndv_ma: 'NDV000001', ndv_ten: 'Ăn uống' })],
      [nganhModel, 'countUsage', async () => ({ so_phi: 0, so_dv: 1, so_dtq: 0 })],
    ],
    async () => {
      await assert.rejects(
        () => nganhService.create({ ndv_ten: 'Ăn uống nhà hàng', ndv_ma_cha: 'NDV000001' }),
        (err) => err.status === 409 && err.code === 'CONFLICT'
      );
    }
  );
});

test('2A.6 Ghi chiết khấu đúng stmdtdl_ma của Sàn đang đăng nhập', async () => {
  let captured = null;
  await withPatches(
    [
      [nganhModel, 'findNganh', async () => ({ ndv_ma: 'NDV000009', ndv_ten: 'Vé tham quan' })],
      [nganhModel, 'countChildren', async () => 0],
      [nganhModel, 'insertChietKhau', async (...args) => {
        captured = args.slice(0, 3);
        return { ndv_ma: 'NDV000009', pcks_phantram: '12.50' };
      }],
      [feeModel, 'findCurrent', async () => null],
      [notifyService, 'notifyAudience', async () => ({ so_kdl_nhan: 0 })],
      [tx, 'withTransaction', async (work) => work({ query: async () => ({ rows: [] }) })],
    ],
    async () => {
      await nganhService.addChietKhau('NDV000009', '12.50', 'SAN000001');
    }
  );
  assert.deepEqual(captured, ['NDV000009', 'SAN000001', '12.50']);
});

test('2A.7 Danh mục gốc: chặn trùng tên (409) và ánh xạ FK (409 FK_CONSTRAINT)', async () => {
  await withPatches(
    [[baseModel, 'findDoiTuongVeByTen', async () => ({ dtv_ma: 'DTV000001', dtv_ten: 'Người lớn' })]],
    async () => {
      await assert.rejects(
        () => baseService.create('doi_tuong_ve', { dtv_ten: 'Người lớn', dtv_mota: null }),
        (err) => err.status === 409 && err.code === 'DUPLICATE_RESOURCE'
      );
    }
  );

  await withPatches(
    [[baseModel, 'deleteNganHang', async () => {
      const err = new Error('violates foreign key constraint');
      err.code = '23503';
      throw err;
    }]],
    async () => {
      await assert.rejects(
        () => baseService.remove('ngan_hang', 'NHG000001'),
        (err) => err.status === 409 && err.code === 'FK_CONSTRAINT'
      );
    }
  );
});

test('2A.8 Phân quyền: KH/KDL gọi /api/san/* bị chặn 403, chưa đăng nhập 401', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  try {
    const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);
    const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000001' }, env.JWT_SECRET);

    for (const token of [khToken, kdlToken]) {
      const res = await fetch(`${base}/san/doi-tuong-ve`, { headers: { Authorization: `Bearer ${token}` } });
      assert.equal(res.status, 403);
    }
    const anonymous = await fetch(`${base}/san/nganh-dich-vu`);
    assert.equal(anonymous.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
