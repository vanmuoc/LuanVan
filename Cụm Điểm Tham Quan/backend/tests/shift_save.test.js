process.env.NODE_ENV = 'test';

/**
 * Lưu khung giờ không cần duyệt lại (Dịch vụ / Điểm tham quan).
 * Mock tầng model/guard để kiểm tra nghiệp vụ; phần HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const guard = require('../src/shared/services/ownershipGuard');
const dvModel = require('../src/models/kdl/dichVuKdlModel');
const dtqModel = require('../src/models/kdl/diemThamQuanModel');
const dvService = require('../src/services/kdl/dichVuKdlService');
const dtqService = require('../src/services/kdl/diemThamQuanService');
const timeFeeModel = require('../src/models/kdl/kdlTimeFeeModel');
const timeFeeService = require('../src/services/kdl/kdlTimeFeeService');
const { saveShifts } = require('../src/shared/services/productShiftService');
const { validateKhungGioAssignment } = require('../src/validators/kdl/kdlProductValidator');

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

function fakeClient() {
  return { query: async () => ({ rows: [], rowCount: 0 }), release: () => {} };
}

test('Shift.1 Validator: bắt buộc 1-20 khung giờ, tự bỏ trùng', () => {
  assert.deepEqual(
    validateKhungGioAssignment({ kgpvkdl_ma: ['KG2', 'KG1', 'KG2'] }).kgpvkdl_ma,
    ['KG2', 'KG1']
  );
  const reject = (body) =>
    assert.throws(() => validateKhungGioAssignment(body), (err) => err.status === 422 && err.code === 'VALIDATION_ERROR');
  reject({});
  reject({ kgpvkdl_ma: [] });
  reject({ kgpvkdl_ma: Array.from({ length: 21 }, (_, i) => `KG${i}`) });
});

test('Shift.2 Lưu khung giờ không ghi trạng thái duyệt (DV đã duyệt vẫn DA_DUYET)', async () => {
  let replaced = null;
  let statusCalls = 0;
  await withPatches(
    [
      [db, 'connect', async () => fakeClient()],
      [guard, 'assertKhungGioListOwnedByKdl', async () => {}],
      [dvModel, 'findDichVu', async () => ({ dvkdl_ma: 'DV000001', ttduyet_ma: 'DA_DUYET' })],
      [dvModel, 'replaceKhungGio', async (ma, ids) => { replaced = { ma, ids }; }],
      [dvModel, 'insertStatus', async () => { statusCalls += 1; }],
    ],
    async () => {
      await saveShifts('dv', 'KDL000001', 'DV000001', ['KG1', 'KG2'], dvModel);
    }
  );
  assert.deepEqual(replaced, { ma: 'DV000001', ids: ['KG1', 'KG2'] });
  assert.equal(statusCalls, 0);
});

test('Shift.3 Lưu khung giờ cho ĐTQ: dùng đúng model và không ghi trạng thái', async () => {
  let replaced = null;
  let statusCalls = 0;
  await withPatches(
    [
      [db, 'connect', async () => fakeClient()],
      [guard, 'assertKhungGioListOwnedByKdl', async () => {}],
      [dtqModel, 'findDiemThamQuan', async () => ({ dtq_ma: 'DTQ000001', ttduyet_ma: 'CHUA_GUI_DUYET' })],
      [dtqModel, 'replaceKhungGio', async (ma, ids) => { replaced = { ma, ids }; }],
      [dtqModel, 'insertStatus', async () => { statusCalls += 1; }],
    ],
    async () => {
      await saveShifts('dtq', 'KDL000001', 'DTQ000001', ['KG3'], dtqModel);
    }
  );
  assert.deepEqual(replaced, { ma: 'DTQ000001', ids: ['KG3'] });
  assert.equal(statusCalls, 0);
});

test('Shift.4 Sản phẩm không thuộc KDL 404; khung giờ không hợp lệ thì không ghi dữ liệu', async () => {
  let replaced = 0;
  const base = [
    [db, 'connect', async () => fakeClient()],
    [dvModel, 'replaceKhungGio', async () => { replaced += 1; }],
    [dvModel, 'insertStatus', async () => { replaced += 1; }],
  ];
  await withPatches(
    [...base, [dvModel, 'findDichVu', async () => null]],
    async () => {
      await assert.rejects(
        () => saveShifts('dv', 'KDL000001', 'DV999999', ['KG1'], dvModel),
        (err) => err.status === 404 && err.code === 'NOT_FOUND'
      );
    }
  );
  await withPatches(
    [
      ...base,
      [dvModel, 'findDichVu', async () => ({ dvkdl_ma: 'DV000001' })],
      [guard, 'assertKhungGioListOwnedByKdl', async () => {
        const { AppError } = require('../src/shared/errors/AppError');
        throw new AppError('FORBIDDEN', 403, 'Khung giờ không thuộc Khu du lịch của bạn');
      }],
    ],
    async () => {
      await assert.rejects(
        () => saveShifts('dv', 'KDL000001', 'DV000001', ['KG_OTHER'], dvModel),
        (err) => err.status === 403
      );
    }
  );
  assert.equal(replaced, 0);
});

test('Shift.5 HTTP PUT /khung-gio trả chi tiết mới, body rỗng bị 422', async () => {
  let called = null;
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const token = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000042' }, env.JWT_SECRET);
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  try {
    await withPatches(
      [
        [dtqService, 'updateKhungGio', async (kdlMa, ma, ids) => { called = { kdlMa, ma, ids }; }],
        [dtqService, 'getDiemThamQuan', async () => ({ dtq_ma: 'DTQ000001', kgpvkdl_ma: ['KG1'] })],
      ],
      async () => {
        const res = await fetch(`${base}/kdl/diem-tham-quan/DTQ000001/khung-gio`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ kgpvkdl_ma: ['KG1', 'KG1'] }),
        });
        assert.equal(res.status, 200);
        const body = await res.json();
        assert.equal(body.message, 'Đã cập nhật khung giờ');
        assert.deepEqual(body.data.kgpvkdl_ma, ['KG1']);

        const bad = await fetch(`${base}/kdl/diem-tham-quan/DTQ000001/khung-gio`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ kgpvkdl_ma: [] }),
        });
        assert.equal(bad.status, 422);
      }
    );
  } finally {
    server.close();
  }
  assert.deepEqual(called, { kdlMa: 'KDL000042', ma: 'DTQ000001', ids: ['KG1'] });
});

test('Shift.6 Ngừng phục vụ khung giờ cuối cùng của sản phẩm bị chặn 409', async () => {
  let deactivated = false;
  await withPatches(
    [
      [timeFeeModel, 'findKhungGio', async () => ({ kgpvkdl_ma: 'KG1', kgpvkdl_trangthai: true })],
      [timeFeeModel, 'countKhungGioUsage', async () => ({ so_dv: 1, so_dtq: 0, so_phat_sinh_khac: 0 })],
      [timeFeeModel, 'findProductsLosingLastShift', async () => [
        { loai: 'dịch vụ', ma: 'DV000001', ten: 'Combo cáp treo' },
      ]],
      [timeFeeModel, 'deactivateKhungGio', async () => { deactivated = true; }],
    ],
    async () => {
      await assert.rejects(
        () => timeFeeService.deleteKhungGio('KDL000001', 'KG1'),
        (err) => err.status === 409 && /Combo cáp treo/.test(err.message)
      );
    }
  );
  assert.equal(deactivated, false);
});

test('Shift.8 Khung giờ đã ngừng phục vụ từ trước thì dọn được, không chặn oan', async () => {
  let deactivated = false;
  await withPatches(
    [
      [timeFeeModel, 'findKhungGio', async () => ({ kgpvkdl_ma: 'KG1', kgpvkdl_trangthai: false })],
      [timeFeeModel, 'countKhungGioUsage', async () => ({ so_dv: 1, so_dtq: 0, so_phat_sinh_khac: 0 })],
      [timeFeeModel, 'findProductsLosingLastShift', async () => {
        throw new Error('không được kiểm tra lại khung giờ đã ngừng');
      }],
      [timeFeeModel, 'deactivateKhungGio', async () => { deactivated = true; }],
    ],
    async () => {
      const res = await timeFeeService.deleteKhungGio('KDL000001', 'KG1');
      assert.equal(res.deactivated, true);
    }
  );
  assert.equal(deactivated, true);
});

test('Shift.7 Ngừng phục vụ khung giờ còn sản phẩm khác dùng được thì chuyển ngừng hoạt động', async () => {
  let deactivated = false;
  await withPatches(
    [
      [timeFeeModel, 'findKhungGio', async () => ({ kgpvkdl_ma: 'KG1', kgpvkdl_trangthai: true })],
      [timeFeeModel, 'countKhungGioUsage', async () => ({ so_dv: 1, so_dtq: 0, so_phat_sinh_khac: 0 })],
      [timeFeeModel, 'findProductsLosingLastShift', async () => []],
      [timeFeeModel, 'deactivateKhungGio', async () => { deactivated = true; }],
    ],
    async () => {
      const res = await timeFeeService.deleteKhungGio('KDL000001', 'KG1');
      assert.equal(res.deactivated, true);
    }
  );
  assert.equal(deactivated, true);
});

