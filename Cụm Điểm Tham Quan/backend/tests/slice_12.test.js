process.env.NODE_ENV = 'test';

/**
 * Gói 12 — NC-02: xem biểu phí chiết khấu ngành theo thời điểm.
 * Chỉ mock tầng model/service (không cần DB); bảo đảm mốc xem không làm đổi
 * quyền sửa mốc, không ảnh hưởng đơn hàng và không nhân bản SQL cây ngành.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const db = require('../src/config/db');
const readModel = require('../src/models/common/nganhDichVuReadModel');
const nganhModel = require('../src/models/san/sanNganhChietKhauModel');
const feeModel = require('../src/models/san/sanNganhChietKhauFeeModel');
const treeService = require('../src/services/san/sanNganhChietKhauService');
const schedule = require('../src/services/san/sanChietKhauScheduleService');
const orderRead = require('../src/models/kh/khOrderReadModel');
const { parseAsOfQuery } = require('../src/validators/san/sanCatalogValidator');

const AS_OF = '2026-06-01T00:00:00.000Z';

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

test('12.1 Cây ngành dùng tham số mốc xem, không còn NOW() cứng cho mức phí', async () => {
  const calls = [];
  const result = await withPatches(
    [[db, 'query', async (sql, params) => {
      calls.push({ sql, params });
      return { rows: [{ ndv_ma: 'NDV000001', ndv_ten: 'Ăn uống', so_con: 0, pcks_phantram_hien_hanh: '12.00' }] };
    }]],
    () => readModel.listNganhDichVu(AS_OF)
  );

  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].params, [AS_OF]);
  assert.match(calls[0].sql, /COALESCE\(\$1::timestamptz,\s*NOW\(\)\)/);
  assert.match(calls[0].sql, /pcks_thoidiem\s*<=\s*COALESCE/);
  assert.match(calls[0].sql, /pcks_thoidiem\s*>\s*COALESCE/);
  assert.doesNotMatch(calls[0].sql, /pcks_thoidiem\s*<=\s*NOW\(\)/);
  assert.equal(result[0].is_leaf, true);
});

test('12.2 Không truyền mốc xem thì vẫn chạy tham số null (server tự dùng NOW())', async () => {
  const calls = [];
  await withPatches(
    [[db, 'query', async (sql, params) => {
      calls.push({ sql, params });
      return { rows: [] };
    }]],
    () => readModel.listNganhDichVu()
  );
  assert.deepEqual(calls[0].params, [null]);
  assert.match(calls[0].sql, /COALESCE\(\$1::timestamptz,\s*NOW\(\)\)/);
});

test('12.3 listTree trả kèm thoi_diem_xem/la_hien_tai đúng chế độ', async () => {
  const nodes = [{ ndv_ma: 'NDV000001', ndv_ten: 'Ăn uống', so_con: 0 }];
  await withPatches([[nganhModel, 'listNganh', async () => nodes]], async () => {
    const hienTai = await treeService.listTree();
    assert.equal(hienTai.la_hien_tai, true);
    assert.ok(hienTai.thoi_diem_xem);
    assert.deepEqual(hienTai.nodes, [{ ...nodes[0], is_leaf: true }]);

    const theoMoc = await treeService.listTree(AS_OF);
    assert.equal(theoMoc.la_hien_tai, false);
    assert.equal(theoMoc.thoi_diem_xem, AS_OF);
  });
});

test('12.4 parseAsOfQuery: datetime-local là giờ VN, rỗng = hiện tại, rác = 422', () => {
  assert.equal(parseAsOfQuery('2027-01-01T00:00'), '2026-12-31T17:00:00.000Z');
  assert.equal(parseAsOfQuery(undefined), null);
  assert.equal(parseAsOfQuery('   '), null);
  assert.throws(
    () => parseAsOfQuery('31/12/2026 00:00'),
    (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
  );
});

test('12.5 Lịch sử mốc: trang_thai theo NOW thật, tô sáng theo mốc xem', async () => {
  const history = [
    { pcks_thoidiem: '2026-09-01T00:00:00.000Z', pcks_phantram: '15.00', da_ap_dung: false },
    { pcks_thoidiem: '2026-05-01T00:00:00.000Z', pcks_phantram: '12.00', da_ap_dung: true },
    { pcks_thoidiem: '2026-01-01T00:00:00.000Z', pcks_phantram: '10.00', da_ap_dung: true },
  ];
  await withPatches(
    [
      [nganhModel, 'findNganh', async () => ({ ndv_ma: 'NDV000001', ndv_ten: 'Ăn uống' })],
      [feeModel, 'listChietKhau', async () => history.map((row) => ({ ...row }))],
    ],
    async () => {
      const past = await schedule.listChietKhau('NDV000001', AS_OF);
      assert.deepEqual(past.map((r) => r.trang_thai), ['SAP_AP_DUNG', 'DANG_AP_DUNG', 'DA_AP_DUNG']);
      assert.deepEqual(past.map((r) => r.hieu_luc_tai_moc), [false, true, false]);

      const future = await schedule.listChietKhau('NDV000001', '2026-12-01T00:00:00.000Z');
      assert.equal(future[0].hieu_luc_tai_moc, true);
      assert.equal(future[0].trang_thai, 'SAP_AP_DUNG');
    }
  );
});

test('12.6 Cây ngành chỉ còn 1 nguồn SQL; đơn hàng vẫn đọc snapshot <= NOW()', async () => {
  const modelSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'models', 'san', 'sanNganhChietKhauModel.js'), 'utf8');
  const readSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'models', 'common', 'nganhDichVuReadModel.js'), 'utf8');

  assert.doesNotMatch(modelSrc, /LATERAL/i, 'model admin không được lặp SQL cây ngành');
  assert.doesNotMatch(modelSrc, /ORDER BY\s+pcks_thoidiem/i);
  assert.match(modelSrc, /readModel\.listNganhDichVu/);
  assert.match(readSrc, /COALESCE\(\$1::timestamptz,\s*NOW\(\)\)/);

  const sqls = [];
  await withPatches(
    [[db, 'query', async (sql) => {
      sqls.push(sql);
      return { rows: [], rowCount: 0 };
    }]],
    () => orderRead.loadOrderLines('LT000001')
  );
  const orderSql = sqls.find((sql) => /ctlt_dvkdl_tongtienchieckhau/.test(sql));
  assert.ok(orderSql);
  assert.match(orderSql, /ctlt_dvkdl_dongia AS snapshot_dongia/);
  assert.match(orderSql, /pcks_thoidiem\s*<=\s*NOW\(\)/);
});
