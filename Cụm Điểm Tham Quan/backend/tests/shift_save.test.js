process.env.NODE_ENV = 'test';

/**
 * NC-08 — Khung giờ thuộc sở hữu riêng từng Dịch vụ / Điểm tham quan (1-n):
 * - Thêm/sửa/xóa inline khi tạo hoặc chỉnh sửa sản phẩm (kèm temp_id_map, không reset DA_DUYET khi chỉ sửa vận hành)
 * - Khóa sửa giờ & chuyển sang Ngừng phục vụ nếu đã phát sinh chitietlichtrinh_*; xóa cứng nếu chưa phát sinh
 * - Chặn 409 nếu xóa/ngừng khung giờ hoạt động cuối cùng của sản phẩm
 * - Trang /kdl/khung-gio: XOR chủ sở hữu khi tạo, khóa đổi chủ sở hữu khi sửa, trả kèm loai & san_pham_slug
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const guard = require('../src/shared/services/ownershipGuard');
const codeGen = require('../src/shared/utils/codeGenerator');
const dvModel = require('../src/models/kdl/dichVuKdlModel');
const dtqModel = require('../src/models/kdl/diemThamQuanModel');
const shiftModel = require('../src/models/kdl/kdlProductShiftModel');
const dtqService = require('../src/services/kdl/diemThamQuanService');
const timeFeeModel = require('../src/models/kdl/kdlTimeFeeModel');
const timeFeeService = require('../src/services/kdl/kdlTimeFeeService');
const { saveShifts } = require('../src/shared/services/productShiftService');
const { validateKhungGioAssignment } = require('../src/validators/kdl/kdlProductValidator');
const { validateCreateKhungGio } = require('../src/validators/kdl/kdlConfigValidator');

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

const SAMPLE_SHIFT = {
  kgpvkdl_ten: 'Ca sáng',
  kgpvkdl_batdau: '08:00',
  kgpvkdl_ketthuc: '12:00',
  kgpvkdl_trangthai: true,
};

test('Shift.1 Validator inline: bắt buộc 1-20 khung giờ, ít nhất 1 ca bật, cấm trùng mã', () => {
  const parsed = validateKhungGioAssignment({
    khung_gio: [
      { temp_id: 'tmp_1', ...SAMPLE_SHIFT },
      { kgpvkdl_ma: 'KGPV000002', kgpvkdl_ten: 'Ca chiều', kgpvkdl_batdau: '13:00', kgpvkdl_ketthuc: '17:00', kgpvkdl_trangthai: false },
    ],
  });
  assert.equal(parsed.khung_gio.length, 2);
  assert.equal(parsed.khung_gio[0].temp_id, 'tmp_1');
  assert.equal(parsed.khung_gio[0].kgpvkdl_batdau, '08:00:00');
  assert.equal(parsed.khung_gio[1].kgpvkdl_trangthai, false);

  const reject = (body) =>
    assert.throws(() => validateKhungGioAssignment(body), (err) => err.status === 422 && err.code === 'VALIDATION_ERROR');

  reject({});
  reject({ khung_gio: [] });
  reject({ khung_gio: [{ ...SAMPLE_SHIFT, kgpvkdl_trangthai: false }] });
  reject({
    khung_gio: [
      { kgpvkdl_ma: 'KG1', ...SAMPLE_SHIFT },
      { kgpvkdl_ma: 'KG1', kgpvkdl_ten: 'Ca trùng', kgpvkdl_batdau: '13:00', kgpvkdl_ketthuc: '15:00' },
    ],
  });
  reject({ khung_gio: Array.from({ length: 21 }, (_, i) => ({ ...SAMPLE_SHIFT, kgpvkdl_ten: `Ca ${i}` })) });
});

test('Shift.2 saveShifts đồng bộ thêm/sửa/xóa/ngừng ca riêng DV mà KHÔNG ghi trạng thái duyệt (giữ DA_DUYET)', async () => {
  const ops = [];
  let statusCalls = 0;
  await withPatches(
    [
      [db, 'connect', async () => fakeClient()],
      [codeGen, 'nextCode', async () => 'KGPV000099'],
      [dvModel, 'findDichVu', async () => ({ dvkdl_ma: 'DV000001', ttduyet_ma: 'DA_DUYET' })],
      [dvModel, 'insertStatus', async () => { statusCalls += 1; }],
      [shiftModel, 'listOwnerShifts', async () => [
        { kgpvkdl_ma: 'KG_KEEP', kgpvkdl_ten: 'Ca sáng', kgpvkdl_batdau: '08:00:00', kgpvkdl_ketthuc: '11:30:00', kgpvkdl_trangthai: true, da_phat_sinh_lich_trinh: true },
        { kgpvkdl_ma: 'KG_DROP_FREE', kgpvkdl_ten: 'Ca trưa', kgpvkdl_batdau: '11:30:00', kgpvkdl_ketthuc: '13:30:00', kgpvkdl_trangthai: true, da_phat_sinh_lich_trinh: false },
        { kgpvkdl_ma: 'KG_DROP_USED', kgpvkdl_ten: 'Ca tối', kgpvkdl_batdau: '18:00:00', kgpvkdl_ketthuc: '21:00:00', kgpvkdl_trangthai: true, da_phat_sinh_lich_trinh: true },
      ]],
      [shiftModel, 'deleteByMa', async (kgMa) => { ops.push(['delete', kgMa]); }],
      [shiftModel, 'deactivateByMa', async (kgMa) => { ops.push(['deactivate', kgMa]); }],
      [shiftModel, 'updateByMa', async (kgMa, _kdl, item) => { ops.push(['update', kgMa, item.kgpvkdl_ten]); }],
      [shiftModel, 'insertForOwner', async (kind, newMa, _kdl, prodMa) => { ops.push(['insert', kind, newMa, prodMa]); }],
      [shiftModel, 'seedOwnerStock', async (kind, prodMa) => { ops.push(['seed', kind, prodMa]); }],
    ],
    async () => {
      const res = await saveShifts(
        'dv',
        'KDL000001',
        'DV000001',
        [
          { kgpvkdl_ma: 'KG_KEEP', kgpvkdl_ten: 'Ca sáng đổi tên', kgpvkdl_batdau: '08:00:00', kgpvkdl_ketthuc: '11:30:00', kgpvkdl_trangthai: true },
          { temp_id: 'tmp_new_1', kgpvkdl_ten: 'Ca chiều mới', kgpvkdl_batdau: '14:00:00', kgpvkdl_ketthuc: '17:00:00', kgpvkdl_trangthai: true },
        ],
        dvModel
      );
      assert.deepEqual(res.temp_id_map, { tmp_new_1: 'KGPV000099' });
    }
  );
  assert.equal(statusCalls, 0);
  assert.deepEqual(ops, [
    ['delete', 'KG_DROP_FREE'],
    ['deactivate', 'KG_DROP_USED'],
    ['update', 'KG_KEEP', 'Ca sáng đổi tên'],
    ['insert', 'dv', 'KGPV000099', 'DV000001'],
    ['seed', 'dv', 'DV000001'],
  ]);
});

test('Shift.3 Chặn sửa giờ khi ca đã có lịch trình (409) & chặn chèn kgpvkdl_ma của sản phẩm khác (403)', async () => {
  await withPatches(
    [
      [db, 'connect', async () => fakeClient()],
      [dtqModel, 'findDiemThamQuan', async () => ({ dtq_ma: 'DTQ000001' })],
      [shiftModel, 'listOwnerShifts', async () => [
        { kgpvkdl_ma: 'KG_LOCKED', kgpvkdl_ten: 'Ca sáng', kgpvkdl_batdau: '08:00:00', kgpvkdl_ketthuc: '11:00:00', kgpvkdl_trangthai: true, da_phat_sinh_lich_trinh: true },
      ]],
    ],
    async () => {
      await assert.rejects(
        () => saveShifts('dtq', 'KDL000001', 'DTQ000001', [
          { kgpvkdl_ma: 'KG_LOCKED', kgpvkdl_ten: 'Ca sáng', kgpvkdl_batdau: '09:00:00', kgpvkdl_ketthuc: '11:00:00', kgpvkdl_trangthai: true },
        ], dtqModel),
        (err) => err.status === 409 && /lịch trình/.test(err.message)
      );

      await assert.rejects(
        () => saveShifts('dtq', 'KDL000001', 'DTQ000001', [
          { kgpvkdl_ma: 'KG_OF_OTHER_PRODUCT', ...SAMPLE_SHIFT },
        ], dtqModel),
        (err) => err.status === 403 && err.code === 'FORBIDDEN'
      );
    }
  );
});

test('Shift.4 HTTP PUT /khung-gio nhận danh sách khung_gio inline, trả chi tiết + temp_id_map, body rỗng bị 422', async () => {
  let called = null;
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const token = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000042' }, env.JWT_SECRET);
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  try {
    await withPatches(
      [
        [dtqService, 'updateKhungGio', async (kdlMa, ma, shifts) => {
          called = { kdlMa, ma, shifts };
          return { dtq_ma: ma, kgpvkdl_ma: ['KGPV000010'], temp_id_map: { tmp_a: 'KGPV000010' } };
        }],
      ],
      async () => {
        const res = await fetch(`${base}/kdl/diem-tham-quan/DTQ000001/khung-gio`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ khung_gio: [{ temp_id: 'tmp_a', ...SAMPLE_SHIFT }] }),
        });
        assert.equal(res.status, 200);
        const body = await res.json();
        assert.equal(body.message, 'Đã cập nhật khung giờ');
        assert.deepEqual(body.data.temp_id_map, { tmp_a: 'KGPV000010' });

        const bad = await fetch(`${base}/kdl/diem-tham-quan/DTQ000001/khung-gio`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ khung_gio: [] }),
        });
        assert.equal(bad.status, 422);
      }
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  assert.equal(called.kdlMa, 'KDL000042');
  assert.equal(called.ma, 'DTQ000001');
  assert.equal(called.shifts[0].temp_id, 'tmp_a');
});

test('Shift.5 Trang /kdl/khung-gio: XOR chủ sở hữu khi tạo, chặn xóa/tắt ca hoạt động cuối cùng (409), khóa giờ khi đã có lịch trình', async () => {
  // 1. Validator tạo mới bắt buộc chọn đúng 1 chủ sở hữu XOR
  const createdBody = validateCreateKhungGio({ loai: 'dich-vu', san_pham_ma: 'DV000001', ...SAMPLE_SHIFT });
  assert.equal(createdBody.dvkdl_ma, 'DV000001');
  assert.equal(createdBody.dtq_ma, null);
  assert.throws(
    () => validateCreateKhungGio({ dvkdl_ma: 'DV000001', dtq_ma: 'DTQ000001', ...SAMPLE_SHIFT }),
    (err) => err.status === 422
  );
  assert.throws(() => validateCreateKhungGio({ ...SAMPLE_SHIFT }), (err) => err.status === 422);

  // 2. Xóa khung giờ hoạt động duy nhất của sản phẩm -> chặn 409
  await withPatches(
    [
      [timeFeeModel, 'findKhungGio', async () => ({
        kgpvkdl_ma: 'KG1', kgpvkdl_trangthai: true, dvkdl_ma: 'DV000001', dvkdl_ten: 'Combo cáp treo',
      })],
      [timeFeeModel, 'countOtherActiveShifts', async () => 0],
    ],
    async () => {
      await assert.rejects(
        () => timeFeeService.deleteKhungGio('KDL000001', 'KG1'),
        (err) => err.status === 409 && /Combo cáp treo/.test(err.message)
      );
    }
  );

  // 3. Sửa giờ bắt đầu/kết thúc trên ca đã có lịch trình -> chặn 409; giữ nguyên giờ + sửa tên -> thành công
  await withPatches(
    [
      [timeFeeModel, 'findKhungGio', async () => ({
        kgpvkdl_ma: 'KG1', kgpvkdl_ten: 'Ca sáng', kgpvkdl_batdau: '08:00:00', kgpvkdl_ketthuc: '12:00:00',
        kgpvkdl_trangthai: true, dvkdl_ma: 'DV000001', dvkdl_ten: 'Combo cáp treo',
      })],
      [timeFeeModel, 'countItineraryUsage', async () => ({ so_dv: 2, so_dtq: 0 })],
      [timeFeeModel, 'updateKhungGio', async (_ma, _kdl, data) => data],
      [timeFeeModel, 'seedOwnerStock', async () => 0],
    ],
    async () => {
      await assert.rejects(
        () => timeFeeService.updateKhungGio('KDL000001', 'KG1', {
          kgpvkdl_ten: 'Ca sáng', kgpvkdl_batdau: '08:30:00', kgpvkdl_ketthuc: '12:00:00', kgpvkdl_trangthai: true,
        }),
        (err) => err.status === 409
      );

      const ok = await timeFeeService.updateKhungGio('KDL000001', 'KG1', {
        kgpvkdl_ten: 'Ca sáng VIP', kgpvkdl_batdau: '08:00:00', kgpvkdl_ketthuc: '12:00:00', kgpvkdl_trangthai: true,
      });
      assert.equal(ok.loai, 'dich-vu');
      assert.ok(ok.san_pham_slug);
    }
  );

  // 4. createKhungGio kiểm tra sản phẩm thuộc KDL bằng ownershipGuard
  let checkedOwner = null;
  await withPatches(
    [
      [guard, 'assertDichVuOwnedByKdl', async (dvMa, kdlMa) => { checkedOwner = [dvMa, kdlMa]; }],
      [codeGen, 'nextCode', async () => 'KGPV000088'],
      [timeFeeModel, 'insertKhungGio', async () => ({ kgpvkdl_ma: 'KGPV000088' })],
      [timeFeeModel, 'seedOwnerStock', async () => 0],
      [timeFeeModel, 'findKhungGio', async () => ({
        kgpvkdl_ma: 'KGPV000088', kgpvkdl_ten: 'Ca sáng', dvkdl_ma: 'DV000001', dvkdl_ten: 'Combo cáp treo',
        kgpvkdl_batdau: '08:00:00', kgpvkdl_ketthuc: '12:00:00', kgpvkdl_trangthai: true, da_phat_sinh_lich_trinh: false,
      })],
    ],
    async () => {
      const created = await timeFeeService.createKhungGio('KDL000001', {
        dvkdl_ma: 'DV000001', dtq_ma: null, ...SAMPLE_SHIFT,
      });
      assert.equal(created.san_pham_ten, 'Combo cáp treo');
      assert.equal(created.loai, 'dich-vu');
    }
  );
  assert.deepEqual(checkedOwner, ['DV000001', 'KDL000001']);
});
