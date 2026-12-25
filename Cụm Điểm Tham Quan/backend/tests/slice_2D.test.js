process.env.NODE_ENV = 'test';

/**
 * Gói 2D — Gửi duyệt, kiểm duyệt Sàn, chi tiết công khai & Preview nội bộ.
 * Mock tầng model/notification để kiểm tra nghiệp vụ; các test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const dvModel = require('../src/models/kdl/dichVuKdlModel');
const dtqModel = require('../src/models/kdl/diemThamQuanModel');
const reviewModel = require('../src/models/kdl/productReviewModel');
const sanModel = require('../src/models/san/sanModerationModel');
const publicModel = require('../src/models/common/publicDetailModel');
const dvService = require('../src/services/kdl/dichVuKdlService');
const dtqService = require('../src/services/kdl/diemThamQuanService');
const sanService = require('../src/services/san/sanModerationService');
const publicService = require('../src/services/common/publicDetailService');
const notification = require('../src/shared/services/notificationService');
const v = require('../src/validators/san/sanModerationValidator');
const { encodeEntitySlug } = require('../src/shared/utils/slugToken');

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

const DV_ROW = { dvkdl_ma: 'DV000001', dvkdl_ten: 'Vé cáp treo', ndv_ma: 'NDV000001' };
const DTQ_ROW = { dtq_ma: 'DTQ000001', dtq_ten: 'Đỉnh núi', ndv_ma: 'NDV000001' };

test('2D.1 Validator kiểm duyệt: bắt buộc lý do >= 5 ký tự khi từ chối/đình chỉ (422)', () => {
  const ok = v.validateModerate({ ttduyet_ma: 'DA_DUYET', noidung: '   ' });
  assert.equal(ok.ttduyet_ma, 'DA_DUYET');
  assert.equal(ok.noidung, null);
  assert.equal(v.validateModerate({ ttduyet_ma: 'DA_TU_CHOI', noidung: 'Sai mô tả' }).noidung, 'Sai mô tả');

  const reject = (body) =>
    assert.throws(() => v.validateModerate(body), (err) => err.status === 422 && err.code === 'VALIDATION_ERROR');

  reject({ ttduyet_ma: 'CHO_DUYET', noidung: 'abcde' });
  reject({ ttduyet_ma: 'DA_TU_CHOI', noidung: 'lỗi' });
  reject({ ttduyet_ma: 'DINH_CHI', noidung: '   ' });
});

test('2D.2 Gửi duyệt: đang CHUA_DUYET hoặc DA_DUYET thì 409 CONFLICT', async () => {
  const patches = (status) => [
    [dvModel, 'findDichVu', async () => DV_ROW],
    [reviewModel, 'latestDvStatus', async () => ({ ttduyet_ma: status })],
    [reviewModel, 'countKdlSepayDefault', async () => 1],
    [reviewModel, 'countKdlCancelPolicy', async () => 1],
    [reviewModel, 'countNganhFee', async () => 1],
    [reviewModel, 'readyDv', async () => ({ so_anh: 1, so_khung_gio: 1, so_gia: 1 })],
    [db, 'connect', async () => fakeClient()],
  ];
  for (const status of ['CHUA_DUYET', 'DA_DUYET', 'DINH_CHI']) {
    await withPatches(patches(status), async () => {
      await assert.rejects(
        () => dvService.submitForReview('KDL000001', 'DV000001'),
        (err) => err.status === 409 && err.code === 'CONFLICT'
      );
    });
  }
});

test('2D.3 Gửi duyệt: thiếu SePay mặc định / phí hủy / biểu phí Sàn / ảnh-giờ-giá đều 422', async () => {
  const base = () => [
    [dvModel, 'findDichVu', async () => DV_ROW],
    [reviewModel, 'latestDvStatus', async () => ({ ttduyet_ma: 'CHUA_GUI_DUYET' })],
    [reviewModel, 'countKdlSepayDefault', async () => 1],
    [reviewModel, 'countKdlCancelPolicy', async () => 1],
    [reviewModel, 'countNganhFee', async () => 1],
    [reviewModel, 'readyDv', async () => ({ so_anh: 1, so_khung_gio: 1, so_gia: 1 })],
    [db, 'connect', async () => fakeClient()],
  ];

  const expect422 = async (patch, msgRe) => {
    await withPatches([...base(), patch], async () => {
      await assert.rejects(
        () => dvService.submitForReview('KDL000001', 'DV000001'),
        (err) => err.status === 422 && err.code === 'VALIDATION_ERROR' && msgRe.test(err.message)
      );
    });
  };

  await expect422([reviewModel, 'countKdlSepayDefault', async () => 0], /SePay/);
  await expect422([reviewModel, 'countKdlCancelPolicy', async () => 0], /phí hủy/);
  await expect422([reviewModel, 'countNganhFee', async () => 0], /chiết khấu/);
  await expect422([reviewModel, 'readyDv', async () => ({ so_anh: 0, so_khung_gio: 1, so_gia: 1 })], /1 ảnh/);
  await expect422([reviewModel, 'readyDv', async () => ({ so_anh: 1, so_khung_gio: 0, so_gia: 1 })], /khung giờ/);
  await expect422([reviewModel, 'readyDv', async () => ({ so_anh: 1, so_khung_gio: 1, so_gia: 0 })], /mức giá/);
});

test('2D.4 Gửi duyệt hợp lệ: ghi lịch sử CHUA_DUYET + notifySan', async () => {
  let inserted = null;
  let notified = null;
  await withPatches(
    [
      [dvModel, 'findDichVu', async () => DV_ROW],
      [reviewModel, 'latestDvStatus', async () => ({ ttduyet_ma: 'DA_TU_CHOI' })],
      [reviewModel, 'countKdlSepayDefault', async () => 1],
      [reviewModel, 'countKdlCancelPolicy', async () => 1],
      [reviewModel, 'countNganhFee', async () => 1],
      [reviewModel, 'readyDv', async () => ({ so_anh: 2, so_khung_gio: 1, so_gia: 3 })],
      [reviewModel, 'insertDvStatus', async (...args) => {
        inserted = args;
      }],
      [notification, 'notifySan', async (payload) => {
        notified = payload;
      }],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      const res = await dvService.submitForReview('KDL000001', 'DV000001');
      assert.equal(res.ttduyet_ma, 'CHUA_DUYET');
      assert.equal(res.submitted, true);
    }
  );
  assert.equal(inserted[0], 'DV000001');
  assert.equal(inserted[1], 'CHUA_DUYET');
  assert.match(notified.noidung, /Vé cáp treo/);
});

test('2D.5 Điểm tham quan gửi duyệt dùng đúng model DTQ', async () => {
  let inserted = null;
  await withPatches(
    [
      [dtqModel, 'findDiemThamQuan', async () => DTQ_ROW],
      [reviewModel, 'latestDtqStatus', async () => ({ ttduyet_ma: 'CHUA_GUI_DUYET' })],
      [reviewModel, 'countKdlSepayDefault', async () => 1],
      [reviewModel, 'countKdlCancelPolicy', async () => 1],
      [reviewModel, 'countNganhFee', async () => 1],
      [reviewModel, 'readyDtq', async () => ({ so_anh: 1, so_khung_gio: 1, so_gia: 1 })],
      [reviewModel, 'insertDtqStatus', async (...args) => {
        inserted = args;
      }],
      [notification, 'notifySan', async () => {}],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      await dtqService.submitForReview('KDL000001', 'DTQ000001');
    }
  );
  assert.equal(inserted[0], 'DTQ000001');
  assert.equal(inserted[1], 'CHUA_DUYET');
});

test('2D.6 Kiểm duyệt Sàn: duyệt không cần lý do, từ chối thiếu lý do 422, hợp lệ ghi lịch sử + notifyKdl', async () => {
  let inserted = null;
  let notified = null;
  const patches = (status, noidung) => [
    [sanModel, 'findDichVu', async () => ({ ...DV_ROW, kdl_ma: 'KDL000001' })],
    [sanModel, 'insertDichVuStatus', async (...args) => {
      inserted = args;
    }],
    [notification, 'notifyKdl', async (payload) => {
      notified = payload;
    }],
    [db, 'connect', async () => fakeClient()],
    [sanService, 'moderate', sanService.moderate],
  ];

  await withPatches(patches('DA_DUYET', ''), async () => {
    const res = await sanService.moderate('dich-vu', 'DV000001', { ttduyet_ma: 'DA_DUYET', noidung: '' });
    assert.equal(res.ttduyet_ma, 'DA_DUYET');
  });
  assert.equal(inserted[1], 'DA_DUYET');
  assert.equal(notified.kdl_ma, 'KDL000001');

  await withPatches(patches('DA_TU_CHOI', 'lỗi'), async () => {
    await assert.rejects(
      () => sanService.moderate('dich-vu', 'DV000001', { ttduyet_ma: 'DA_TU_CHOI', noidung: 'lỗi' }),
      (err) => err.status === 422
    );
  });

  await withPatches(patches('DA_TU_CHOI', 'Ảnh mờ'), async () => {
    await sanService.moderate('dich-vu', 'DV000001', { ttduyet_ma: 'DA_TU_CHOI', noidung: 'Ảnh mờ' });
  });
  assert.equal(inserted[1], 'DA_TU_CHOI');
  assert.match(notified.noidung, /Ảnh mờ/);

  await withPatches([[sanModel, 'findDichVu', async () => null]], async () => {
    await assert.rejects(
      () => sanService.moderate('dich-vu', 'DV404', { ttduyet_ma: 'DA_DUYET' }),
      (err) => err.status === 404
    );
  });
});

test('2D.7 Chi tiết DV đã duyệt: tăng lượt xem; chưa duyệt chỉ owner/Sàn được preview, không tăng lượt xem', async () => {
  const slug = encodeEntitySlug('Dịch vụ A', 'DV000001');
  const approved = { dvkdl_ma: 'DV000001', dvkdl_ten: 'Dịch vụ A', kdl_ma: 'KDL000001', kdl_ten: 'KDL A', ttduyet_ma: 'DA_DUYET', dvkdl_luotxem: 4 };
  let increments = 0;
  await withPatches(
    [
      [publicModel, 'findDichVu', async () => ({ ...approved })],
      [publicModel, 'incrementDichVuView', async () => {
        increments += 1;
      }],
    ],
    async () => {
      const res = await publicService.getDichVu(slug, {});
      assert.equal(res.is_preview, false);
      assert.equal(res.dvkdl_luotxem, 5);
      assert.ok(res.dvkdl_slug);
      assert.ok(res.kdl_slug);
    }
  );
  assert.equal(increments, 1);

  const pending = { ...approved, ttduyet_ma: 'CHUA_DUYET', noidung: 'Sàn đang xét hồ sơ' };
  let previewIncrements = 0;
  await withPatches(
    [
      [publicModel, 'findDichVu', async () => ({ ...pending })],
      [publicModel, 'incrementDichVuView', async () => {
        previewIncrements += 1;
      }],
    ],
    async () => {
      await assert.rejects(() => publicService.getDichVu(slug, undefined), (err) => err.status === 404);
      await assert.rejects(
        () => publicService.getDichVu(slug, { role: 'KDL', kdl_ma: 'KDL999999' }),
        (err) => err.status === 404
      );
      const owner = await publicService.getDichVu(slug, { role: 'KDL', kdl_ma: 'KDL000001' });
      assert.equal(owner.is_preview, true);
      assert.equal(owner.ly_do, 'Sàn đang xét hồ sơ');
      const san = await publicService.getDichVu(slug, { role: 'SAN' });
      assert.equal(san.is_preview, true);
    }
  );
  assert.equal(previewIncrements, 0);
});

test('2D.8 Chi tiết DTQ đã duyệt tăng lượt xem; chưa duyệt chặn người ngoài 404', async () => {
  const slug = encodeEntitySlug('Đỉnh núi', 'DTQ000001');
  const approved = { dtq_ma: 'DTQ000001', dtq_ten: 'Đỉnh núi', kdl_ma: 'KDL000001', kdl_ten: 'KDL A', ttduyet_ma: 'DA_DUYET', dtq_luotxem: 9 };
  let increments = 0;
  await withPatches(
    [
      [publicModel, 'findDiemThamQuan', async () => ({ ...approved })],
      [publicModel, 'incrementDiemThamQuanView', async () => {
        increments += 1;
      }],
    ],
    async () => {
      const res = await publicService.getDiemThamQuan(slug, null);
      assert.equal(res.is_preview, false);
      assert.equal(res.dtq_luotxem, 10);
    }
  );
  assert.equal(increments, 1);

  await withPatches([[publicModel, 'findDiemThamQuan', async () => ({ ...approved, ttduyet_ma: 'DINH_CHI', noidung: 'Vi phạm' })]], async () => {
    await assert.rejects(() => publicService.getDiemThamQuan(slug, { role: 'KH' }), (err) => err.status === 404);
    const owner = await publicService.getDiemThamQuan(slug, { role: 'KDL', kdl_ma: 'KDL000001' });
    assert.equal(owner.is_preview, true);
  });
});

test('2D.9 HTTP: KDL gửi duyệt lấy kdl_ma từ token, không tin body', async () => {
  const calls = [];
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const token = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000042' }, env.JWT_SECRET);
  try {
    await withPatches(
      [
        [dvService, 'submitForReview', async (kdlMa, ma) => {
          calls.push([kdlMa, ma]);
          return { submitted: true, ttduyet_ma: 'CHUA_DUYET', message: 'Đã gửi' };
        }],
        [dtqService, 'submitForReview', async (kdlMa, ma) => {
          calls.push([kdlMa, ma]);
          return { submitted: true, ttduyet_ma: 'CHUA_DUYET', message: 'Đã gửi' };
        }],
      ],
      async () => {
        const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
        const dvRes = await fetch(`${base}/kdl/dich-vu/DV000001/gui-duyet`, { method: 'POST', headers, body: JSON.stringify({ kdl_ma: 'KDL999999' }) });
        assert.equal(dvRes.status, 200);
        const dtqRes = await fetch(`${base}/kdl/diem-tham-quan/DTQ000001/gui-duyet`, { method: 'POST', headers, body: JSON.stringify({ kdl_ma: 'KDL999999' }) });
        assert.equal(dtqRes.status, 200);
      }
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  assert.deepEqual(calls, [
    ['KDL000042', 'DV000001'],
    ['KDL000042', 'DTQ000001'],
  ]);
});

test('2D.10 HTTP: kiểm duyệt chỉ SAN, chi tiết công khai nhận token tùy chọn', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  try {
    const sanToken = jwt.sign({ role: 'SAN', stmdtdl_ma: 'SAN000001' }, env.JWT_SECRET);
    const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000001' }, env.JWT_SECRET);
    const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);

    await withPatches([[sanService, 'list', async () => []]], async () => {
      const okRes = await fetch(`${base}/san/kiem-duyet/dich-vu`, { headers: { Authorization: `Bearer ${sanToken}` } });
      assert.equal(okRes.status, 200);
    });
    for (const token of [kdlToken, khToken]) {
      const res = await fetch(`${base}/san/kiem-duyet/dich-vu`, { headers: { Authorization: `Bearer ${token}` } });
      assert.equal(res.status, 403);
    }
    const anon = await fetch(`${base}/san/kiem-duyet/diem-tham-quan`);
    assert.equal(anon.status, 401);

    const slug = encodeURIComponent(encodeEntitySlug('Dịch vụ A', 'DV000001'));
    const seen = [];
    await withPatches(
      [
        [publicService, 'getDichVu', async (_slug, auth) => {
          seen.push(auth);
          return { is_preview: true };
        }],
      ],
      async () => {
        const withAuth = await fetch(`${base}/public/chi-tiet/dich-vu/${slug}`, { headers: { Authorization: `Bearer ${kdlToken}` } });
        assert.equal(withAuth.status, 200);
        const noAuth = await fetch(`${base}/public/chi-tiet/dich-vu/${slug}`);
        assert.equal(noAuth.status, 200);
      }
    );
    assert.equal(seen[0].role, 'KDL');
    assert.equal(seen[0].kdl_ma, 'KDL000001');
    assert.equal(seen[1], undefined);

    const bad = await fetch(`${base}/public/chi-tiet/dich-vu/bad~short`);
    assert.equal(bad.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
