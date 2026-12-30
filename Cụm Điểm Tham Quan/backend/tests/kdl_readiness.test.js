process.env.NODE_ENV = 'test';

/**
 * Preflight điều kiện tạo / gửi duyệt Dịch vụ & Điểm tham quan.
 * Mock tầng model để kiểm tra cổng chặn + câu thông báo; test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const reviewModel = require('../src/models/kdl/productReviewModel');
const readinessModel = require('../src/models/kdl/kdlReadinessModel');
const dvModel = require('../src/models/kdl/dichVuKdlModel');
const dtqModel = require('../src/models/kdl/diemThamQuanModel');
const readinessService = require('../src/services/kdl/kdlProductReadinessService');

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

function basePatches({ sepay = { so_tai_khoan: 1, so_co_secret: 1, so_mac_dinh: 1 }, policy = 1, kdv = 1, danhMuc = 1, nganhLa = 1 } = {}) {
  return [
    [readinessModel, 'countKdv', async () => kdv],
    [readinessModel, 'countDanhMucDv', async () => danhMuc],
    [readinessModel, 'countDanhMucDtq', async () => danhMuc],
    [readinessModel, 'countLeafNganh', async () => nganhLa],
    [readinessModel, 'kdlPayeeStatus', async () => sepay],
    [reviewModel, 'countKdlCancelPolicy', async () => policy],
  ];
}

const find = (res, ma) => res.danh_sach.find((x) => x.ma === ma);

test('READY.1 Đủ cấu hình: cho tạo nháp và gửi duyệt', async () => {
  await withPatches(basePatches(), async () => {
    const res = await readinessService.getReadiness('KDL000001', { loai: 'dv' });
    assert.equal(res.co_the_tao_nhap, true);
    assert.equal(res.co_the_gui_duyet, true);
    assert.equal(res.so_dat, res.so_dieu_kien);
    assert.equal(find(res, 'khu_dich_vu').dat, true);
    assert.equal(find(res, 'chinh_sach_huy').dat, true);
  });
});

test('READY.2 Thiếu khu dịch vụ / danh mục / ngành lá: chặn tạo nháp', async () => {
  await withPatches(basePatches({ kdv: 0, danhMuc: 0, nganhLa: 0 }), async () => {
    const res = await readinessService.getReadiness('KDL000001', { loai: 'dtq' });
    assert.equal(res.co_the_tao_nhap, false);
    assert.equal(res.co_the_gui_duyet, false);
    assert.equal(find(res, 'khu_dich_vu').muc_do, 'chan_tao');
    assert.equal(find(res, 'khu_dich_vu').hanh_dong, 'cau_hinh_khu_dich_vu');
    assert.equal(find(res, 'danh_muc').hanh_dong, 'cau_hinh_danh_muc');
    assert.equal(find(res, 'nganh_la').hanh_dong, 'de_xuat_danh_muc');
  });
});

test('READY.3 Chưa có tài khoản nhận tiền: cảnh báo đúng bước khắc phục', async () => {
  const sepay = { so_tai_khoan: 0, so_co_secret: 0, so_mac_dinh: 0 };
  await withPatches(basePatches({ sepay }), async () => {
    const res = await readinessService.getReadiness('KDL000001', { loai: 'dv' });
    const cond = find(res, 'sepay_webhook');
    assert.equal(cond.dat, false);
    assert.equal(cond.muc_do, 'chan_gui_duyet');
    assert.equal(cond.hanh_dong, 'cau_hinh_sepay');
    assert.match(cond.tieu_de, /Chưa có tài khoản nhận tiền/);
    assert.equal(res.co_the_tao_nhap, true);
    assert.equal(res.co_the_gui_duyet, false);
  });
});

test('READY.4 Có tài khoản nhưng chưa lưu Webhook Secret / chưa bật mặc định', async () => {
  await withPatches(basePatches({ sepay: { so_tai_khoan: 1, so_co_secret: 0, so_mac_dinh: 0 } }), async () => {
    const res = await readinessService.getReadiness('KDL000001', { loai: 'dv' });
    assert.match(find(res, 'sepay_webhook').tieu_de, /Chưa lưu Webhook Secret/);
    assert.equal(find(res, 'sepay_webhook').dat, false);
  });
  await withPatches(basePatches({ sepay: { so_tai_khoan: 1, so_co_secret: 1, so_mac_dinh: 0 } }), async () => {
    const res = await readinessService.getReadiness('KDL000001', { loai: 'dv' });
    assert.match(find(res, 'sepay_webhook').tieu_de, /Chưa bật tài khoản nhận tiền mặc định/);
    assert.equal(find(res, 'sepay_webhook').thong_diep_gui_duyet, 'Khu du lịch chưa cấu hình tài khoản nhận tiền SePay mặc định có Webhook Secret');
  });
});

test('READY.5 Thiếu chính sách phí hủy: chỉ chặn gửi duyệt, vẫn cho tạo nháp', async () => {
  await withPatches(basePatches({ policy: 0 }), async () => {
    const res = await readinessService.getReadiness('KDL000001', { loai: 'dv' });
    const cond = find(res, 'chinh_sach_huy');
    assert.equal(cond.dat, false);
    assert.equal(cond.muc_do, 'chan_gui_duyet');
    assert.equal(cond.hanh_dong, 'cau_hinh_phi_huy');
    assert.equal(res.co_the_tao_nhap, true);
    assert.equal(res.co_the_gui_duyet, false);
  });
});

test('READY.6 Có mã sản phẩm: kèm điều kiện ảnh / khung giờ / giá / phí ngành', async () => {
  const dvRow = { dvkdl_ma: 'DV000001', dvkdl_ten: 'Vé cáp treo', ndv_ma: 'NDV000001' };
  await withPatches(
    [
      ...basePatches(),
      [dvModel, 'findDichVu', async (ma, kdlMa) => (ma === 'DV000001' && kdlMa === 'KDL000001' ? dvRow : null)],
      [reviewModel, 'readyDv', async () => ({ so_anh: 0, so_khung_gio: 0, so_gia: 0 })],
      [reviewModel, 'countNganhFee', async () => 0],
    ],
    async () => {
      const res = await readinessService.getReadiness('KDL000001', { loai: 'dv', ma: 'DV000001' });
      assert.equal(find(res, 'anh').dat, false);
      assert.equal(find(res, 'khung_gio').dat, false);
      assert.equal(find(res, 'gia').dat, false);
      assert.equal(find(res, 'phi_nganh').dat, false);
      assert.equal(find(res, 'phi_nganh').hanh_dong, 'de_xuat_danh_muc');
      assert.equal(res.co_the_gui_duyet, false);
      assert.equal(
        find(res, 'anh').thong_diep_gui_duyet,
        'Vui lòng thêm ít nhất 1 ảnh cho dịch vụ trước khi gửi duyệt'
      );
    }
  );
});

test('READY.7 Sản phẩm của KDL khác: 404, không lộ dữ liệu', async () => {
  await withPatches(
    [
      ...basePatches(),
      [dtqModel, 'findDiemThamQuan', async () => null],
    ],
    async () => {
      await assert.rejects(
        () => readinessService.getReadiness('KDL000001', { loai: 'dtq', ma: 'DTQ999999' }),
        (err) => err.status === 404 && err.code === 'NOT_FOUND'
      );
    }
  );
});

test('READY.8 Loại sản phẩm không hợp lệ: 422', async () => {
  await assert.rejects(
    () => readinessService.getReadiness('KDL000001', { loai: 'abc' }),
    (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
  );
});

test('READY.9 HTTP: lấy kdl_ma từ token, bỏ qua kdl_ma trong query', async () => {
  const calls = [];
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const token = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000042' }, env.JWT_SECRET);
  try {
    await withPatches(
      [
        [readinessService, 'getReadiness', async (kdlMa, query) => {
          calls.push([kdlMa, query]);
          return { loai: 'dv', co_the_tao_nhap: true, co_the_gui_duyet: false, so_dat: 4, so_dieu_kien: 5, danh_sach: [] };
        }],
      ],
      async () => {
        const res = await fetch(`${base}/kdl/dieu-kien-san-pham?loai=dv&kdl_ma=KDL999999`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        assert.equal(res.status, 200);
        const body = await res.json();
        assert.equal(body.data.co_the_gui_duyet, false);
      }
    );
    const anon = await fetch(`${base}/kdl/dieu-kien-san-pham?loai=dv`);
    assert.equal(anon.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  assert.equal(calls[0][0], 'KDL000042');
  assert.equal(calls[0][1].loai, 'dv');
});
