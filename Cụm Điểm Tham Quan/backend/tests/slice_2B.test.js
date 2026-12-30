process.env.NODE_ENV = 'test';

/**
 * Gói 2B — Cấu hình nội bộ KDL (khu dịch vụ, danh mục, khung giờ, phí hủy)
 * và Đề xuất danh mục lên Sàn. Mock tầng model/service để kiểm tra nghiệp vụ
 * thuần; phần phân quyền chạy HTTP thật qua Express app.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const structureModel = require('../src/models/kdl/kdlStructureModel');
const timeFeeModel = require('../src/models/kdl/kdlTimeFeeModel');
const structureService = require('../src/services/kdl/kdlStructureService');
const timeFeeService = require('../src/services/kdl/kdlTimeFeeService');
const notificationService = require('../src/shared/services/notificationService');
const { validateKhungGio, validatePhiHuy } = require('../src/validators/kdl/kdlConfigValidator');

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

test('2B.1 Validator khung giờ: chuẩn hóa HH:mm → HH:mm:00, chặn ca qua đêm (422)', () => {
  const ok = validateKhungGio({
    kgpvkdl_ten: 'Ca sáng',
    kgpvkdl_batdau: '08:00',
    kgpvkdl_ketthuc: '12:00',
  });
  assert.equal(ok.kgpvkdl_batdau, '08:00:00');
  assert.equal(ok.kgpvkdl_ketthuc, '12:00:00');
  assert.equal(ok.kgpvkdl_trangthai, true);

  assert.equal(
    validateKhungGio({ kgpvkdl_ten: 'Ca tắt', kgpvkdl_batdau: '08:00', kgpvkdl_ketthuc: '09:00', kgpvkdl_trangthai: 'false' })
      .kgpvkdl_trangthai,
    false
  );

  const reject = (body) =>
    assert.throws(() => validateKhungGio(body), (err) => err.status === 422 && err.code === 'VALIDATION_ERROR');

  reject({ kgpvkdl_ten: 'Qua đêm', kgpvkdl_batdau: '22:00', kgpvkdl_ketthuc: '02:00' });
  reject({ kgpvkdl_ten: 'Bằng nhau', kgpvkdl_batdau: '08:00', kgpvkdl_ketthuc: '08:00' });
  reject({ kgpvkdl_ten: 'Sai giờ', kgpvkdl_batdau: '25:00', kgpvkdl_ketthuc: '26:00' });
  reject({ kgpvkdl_ten: '', kgpvkdl_batdau: '08:00', kgpvkdl_ketthuc: '09:00' });
});

test('2B.2 Validator phí hủy: % ngoài [0,100] và số giờ âm bị chặn (422)', () => {
  const ok = validatePhiHuy({
    pphd_kdl_ten: 'Hủy trước 24h',
    pphd_kdl_phantram: '12.5',
    pphd_kdl_thoigiandoi: 24,
  });
  assert.equal(ok.pphd_kdl_phantram, '12.50');
  assert.equal(ok.pphd_kdl_thoigiandoi, 24);
  assert.equal(validatePhiHuy({ pphd_kdl_ten: 'Miễn phí', pphd_kdl_phantram: 0 }).pphd_kdl_thoigiandoi, null);

  const reject = (body) =>
    assert.throws(() => validatePhiHuy(body), (err) => err.status === 422 && err.code === 'VALIDATION_ERROR');

  reject({ pphd_kdl_ten: 'Âm', pphd_kdl_phantram: -1 });
  reject({ pphd_kdl_ten: 'Quá 100', pphd_kdl_phantram: 101 });
  reject({ pphd_kdl_ten: 'Sai kiểu', pphd_kdl_phantram: 'abc' });
  reject({ pphd_kdl_ten: 'Giờ âm', pphd_kdl_phantram: 10, pphd_kdl_thoigiandoi: -5 });
});

test('2B.3 Xóa khung giờ đã phát sinh → ngừng phục vụ thay vì xóa cứng', async () => {
  let deactivated = null;
  let hardDeleted = false;
  await withPatches(
    [
      [timeFeeModel, 'findKhungGio', async () => ({ kgpvkdl_ma: 'KGPV000001', kgpvkdl_trangthai: true, dvkdl_ma: 'DV000001' })],
      [timeFeeModel, 'countOtherActiveShifts', async () => 1],
      [timeFeeModel, 'countItineraryUsage', async () => ({ so_dv: 1, so_dtq: 0 })],
      [timeFeeModel, 'deactivateKhungGio', async (ma, kdlMa) => {
        deactivated = [ma, kdlMa];
        return { kgpvkdl_ma: ma, kgpvkdl_trangthai: false };
      }],
      [timeFeeModel, 'deleteKhungGio', async () => {
        hardDeleted = true;
        return 1;
      }],
    ],
    async () => {
      const result = await timeFeeService.deleteKhungGio('KDL000001', 'KGPV000001');
      assert.equal(result.deactivated, true);
      assert.equal(
        result.message,
        'Khung giờ đã phát sinh trong lịch trình nên được chuyển sang trạng thái Ngừng phục vụ'
      );
    }
  );
  assert.deepEqual(deactivated, ['KGPV000001', 'KDL000001']);
  assert.equal(hardDeleted, false);
});

test('2B.4 Xóa khung giờ chưa phát sinh → cho xóa cứng', async () => {
  let deleted = null;
  await withPatches(
    [
      [timeFeeModel, 'findKhungGio', async () => ({ kgpvkdl_ma: 'KGPV000002', kgpvkdl_trangthai: true, dvkdl_ma: 'DV000001' })],
      [timeFeeModel, 'countOtherActiveShifts', async () => 1],
      [timeFeeModel, 'countItineraryUsage', async () => ({ so_dv: 0, so_dtq: 0 })],
      [timeFeeModel, 'deleteKhungGio', async (ma, kdlMa) => {
        deleted = [ma, kdlMa];
        return 1;
      }],
    ],
    async () => {
      const result = await timeFeeService.deleteKhungGio('KDL000001', 'KGPV000002');
      assert.equal(result.deactivated, false);
    }
  );
  assert.deepEqual(deleted, ['KGPV000002', 'KDL000001']);
});

test('2B.5 Xóa khu dịch vụ: chặn khi có điểm tham quan hoặc là khu duy nhất của dịch vụ (409)', async () => {
  const blockWith = async (refs) => {
    await withPatches(
      [
        [structureModel, 'findKhuDichVu', async () => ({ kdv_ma: 'KDV000001' })],
        [structureModel, 'countKhuDichVuRefs', async () => refs],
      ],
      async () => {
        await assert.rejects(
          () => structureService.deleteKhuDichVu('KDL000001', 'KDV000001'),
          (err) => err.status === 409 && err.code === 'CONFLICT'
        );
      }
    );
  };

  await blockWith({ so_dtq: 1, so_dv: 0, so_dv_chi_con: 0 });
  await blockWith({ so_dtq: 0, so_dv: 1, so_dv_chi_con: 1 });
});

test('2B.6 Xóa danh mục đang chứa sản phẩm → 409 FK_CONSTRAINT', async () => {
  await withPatches(
    [
      [structureModel, 'findDanhMucDv', async () => ({ dmdvkdl_ma: 'DMDV000001' })],
      [structureModel, 'countDanhMucDvRefs', async () => ({ so_dv: 3 })],
    ],
    async () => {
      await assert.rejects(
        () => structureService.deleteDanhMucDv('KDL000001', 'DMDV000001'),
        (err) => err.status === 409 && err.code === 'FK_CONSTRAINT'
      );
    }
  );

  await withPatches(
    [
      [structureModel, 'findDanhMucDtq', async () => ({ dmdtq_ma: 'DMDTQ000001' })],
      [structureModel, 'countDanhMucDtqRefs', async () => ({ so_dtq: 1 })],
    ],
    async () => {
      await assert.rejects(
        () => structureService.deleteDanhMucDtq('KDL000001', 'DMDTQ000001'),
        (err) => err.status === 409 && err.code === 'FK_CONSTRAINT'
      );
    }
  );
});

test('2B.7 Đề xuất danh mục: tiêu đề [Đề xuất danh mục] kèm tên & email KDL', async () => {
  let captured = null;
  await withPatches(
    [
      [
        structureModel,
        'findKdlProfile',
        async () => ({ kdl_ma: 'KDL000001', kdl_ten: 'Vinpearl', kdl_email: 'contact@vinpearl.vn' }),
      ],
      [notificationService, 'notifySan', async (payload) => {
        captured = payload;
        return 'TBS000001';
      }],
    ],
    async () => {
      const result = await structureService.deXuatDanhMuc('KDL000001', {
        loai_de_xuat: 'LOAI_DV',
        ten_de_xuat: 'Dịch vụ chèo thuyền',
        mo_ta: 'Khách có nhu cầu cao',
      });
      assert.equal(result.tbs_ma, 'TBS000001');
    }
  );

  assert.ok(captured.ten.startsWith('[Đề xuất danh mục]'));
  assert.ok(captured.ten.includes('Loại dịch vụ'));
  assert.ok(captured.noidung.includes('Vinpearl'));
  assert.ok(captured.noidung.includes('contact@vinpearl.vn'));
  assert.ok(captured.noidung.includes('Dịch vụ chèo thuyền'));
});

test('2B.8 Cô lập dữ liệu: kdl_ma chỉ lấy từ token, bỏ qua kdl_ma trong body', async () => {
  let firstArg = null;
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const token = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000042' }, env.JWT_SECRET);
  try {
    await withPatches(
      [[structureService, 'createKhuDichVu', async (kdlMa) => {
        firstArg = kdlMa;
        return { kdv_ma: 'KDV000001', kdv_ten: 'Khu A' };
      }]],
      async () => {
        const res = await fetch(`${base}/kdl/khu-dich-vu`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ kdv_ten: 'Khu A', kdv_mota: '', kdl_ma: 'KDL999999' }),
        });
        assert.equal(res.status, 201);
      }
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  assert.equal(firstArg, 'KDL000042');
});

test('2B.9 Phân quyền: SAN/KH gọi /api/kdl/* bị chặn 403, chưa đăng nhập 401', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  try {
    const sanToken = jwt.sign({ role: 'SAN', stmdtdl_ma: 'SAN000001' }, env.JWT_SECRET);
    const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);

    for (const token of [sanToken, khToken]) {
      const res = await fetch(`${base}/kdl/khu-dich-vu`, { headers: { Authorization: `Bearer ${token}` } });
      assert.equal(res.status, 403);
    }
    const anonymous = await fetch(`${base}/kdl/khung-gio`);
    assert.equal(anonymous.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
