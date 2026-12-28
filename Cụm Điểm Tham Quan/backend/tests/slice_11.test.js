process.env.NODE_ENV = 'test';

/**
 * Gói 11 — NC-01: hẹn lịch & thông báo thay đổi phí chiết khấu ngành.
 * Chỉ mock tầng model/service (không cần DB); tập trung vào quy tắc nghiệp vụ
 * và bảo đảm mốc tương lai không ảnh hưởng giá/đơn hàng hiện tại.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const db = require('../src/config/db');
const nganhModel = require('../src/models/san/sanNganhChietKhauModel');
const feeModel = require('../src/models/san/sanNganhChietKhauFeeModel');
const audienceModel = require('../src/models/san/sanNganhChietKhauAudienceModel');
const nganhService = require('../src/services/san/sanNganhChietKhauService');
const notifyService = require('../src/services/san/sanChietKhauNotifyService');
const notification = require('../src/shared/services/notificationService');
const tx = require('../src/shared/utils/tx');
const { validateChietKhau } = require('../src/validators/san/sanCatalogValidator');
const orderRead = require('../src/models/kh/khOrderReadModel');
const itineraryProduct = require('../src/models/kh/itineraryProductModel');
const orderQuery = require('../src/services/kh/khOrderQueryService');
const ticketModel = require('../src/models/kh/khTicketReadModel');
const reviewModel = require('../src/models/kdl/productReviewModel');
const reviewSubmit = require('../src/shared/services/reviewSubmitService');
const incidentRefund = require('../src/services/common/incidentRefundService');
const { encodeEntitySlug } = require('../src/shared/utils/slugToken');

const DAY = 24 * 60 * 60 * 1000;
const FUTURE = new Date(Date.now() + 2 * DAY).toISOString();
const FAKE_CLIENT = { query: async () => ({ rows: [], rowCount: 0 }) };

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

function feePatches(overrides = []) {
  return [
    [nganhModel, 'findNganh', async () => ({ ndv_ma: 'NDV000001', ndv_ten: 'Ăn uống' })],
    [nganhModel, 'countChildren', async () => 0],
    [feeModel, 'findCurrent', async () => ({ pcks_phantram: '10.00', pcks_thoidiem: '2026-01-01T00:00:00.000Z' })],
    [tx, 'withTransaction', async (work) => work(FAKE_CLIENT)],
    ...overrides,
  ];
}

test('11.1 Hẹn mốc tương lai: lưu đúng thoidiem, không tự áp dụng, có tóm tắt thông báo', async () => {
  let inserted = null;
  let notifyCtx = null;
  await withPatches(
    feePatches([
      [feeModel, 'findMilestone', async () => null],
      [nganhModel, 'insertChietKhau', async (...args) => {
        inserted = args;
        return { pcks_thoidiem: FUTURE, pcks_phantram: '12.50', ndv_ma: 'NDV000001', stmdtdl_ma: 'SAN000001' };
      }],
      [notifyService, 'notifyAudience', async (_ma, ctx) => {
        notifyCtx = ctx;
        return { so_kdl_nhan: 2, so_dich_vu: 3, so_diem_tham_quan: 1, kdl_ten: ['A', 'B'] };
      }],
    ]),
    async () => {
      const data = await nganhService.addChietKhau('NDV000001', '12.50', 'SAN000001', FUTURE);
      assert.equal(data.la_tuong_lai, true);
      assert.equal(data.muc_truoc, '10.00');
      assert.equal(data.so_kdl_nhan, 2);
      assert.equal('ndv_ma' in data, false);
      assert.equal('stmdtdl_ma' in data, false);
    }
  );
  assert.equal(inserted[0], 'NDV000001');
  assert.equal(inserted[1], 'SAN000001');
  assert.equal(inserted[2], '12.50');
  assert.equal(inserted[3], FUTURE);
  assert.equal(notifyCtx.hanh_dong, 'THEM');
  assert.equal(notifyCtx.muc_cu, '10.00');
  assert.equal(notifyCtx.muc_moi, '12.50');
});

test('11.2 Áp dụng ngay: không truyền thoidiem thì ghi NOW(), la_tuong_lai = false', async () => {
  let inserted = null;
  await withPatches(
    feePatches([
      [nganhModel, 'insertChietKhau', async (...args) => {
        inserted = args;
        return { pcks_thoidiem: new Date().toISOString(), pcks_phantram: '10.00' };
      }],
      [notifyService, 'notifyAudience', async () => ({ so_kdl_nhan: 0 })],
    ]),
    async () => {
      const data = await nganhService.addChietKhau('NDV000001', '10.00', 'SAN000001');
      assert.equal(data.la_tuong_lai, false);
    }
  );
  assert.equal(inserted[3], null);
});

test('11.3 Mốc hẹn phải cách hiện tại ít nhất 24 giờ; mốc quá khứ bị chặn 422', async () => {
  for (const thoidiem of [
    new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  ]) {
    await withPatches(feePatches(), async () => {
      await assert.rejects(
        () => nganhService.addChietKhau('NDV000001', '10.00', 'SAN000001', thoidiem),
        (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
      );
    });
  }
});

test('11.4 Validator: datetime-local được hiểu là giờ Việt Nam, lưu UTC; chuỗi rỗng = áp dụng ngay', () => {
  const ok = validateChietKhau({ pcks_phantram: '12.5', pcks_thoidiem: '2027-01-01T00:00' });
  assert.equal(ok.pcks_thoidiem, '2026-12-31T17:00:00.000Z');
  assert.equal(validateChietKhau({ pcks_phantram: '12.5' }).pcks_thoidiem, null);
  assert.throws(
    () => validateChietKhau({ pcks_phantram: '12.5', pcks_thoidiem: '31/12/2026 00:00' }),
    (err) => err.status === 422
  );
});

test('11.5 Thông báo: mỗi KDL một thông báo, gom đủ DV/DTQ, không lộ mã kỹ thuật', async () => {
  const audience = [
    { kdl_ma: 'KDL000001', kdl_ten: 'KDL A', loai: 'dich-vu', ten: 'Tour A1' },
    { kdl_ma: 'KDL000001', kdl_ten: 'KDL A', loai: 'dich-vu', ten: 'Tour A2' },
    { kdl_ma: 'KDL000001', kdl_ten: 'KDL A', loai: 'diem-tham-quan', ten: 'Điểm A' },
    { kdl_ma: 'KDL000002', kdl_ten: 'KDL B', loai: 'dich-vu', ten: 'Tour B1' },
  ];
  const sent = [];
  let summary = null;
  await withPatches(
    [
      [audienceModel, 'listAudience', async () => audience],
      [notification, 'notifyKdl', async (payload) => {
        sent.push(payload);
        return 'TBKDL000001';
      }],
    ],
    async () => {
      summary = await notifyService.notifyAudience('NDV000001', {
        ndv_ten: 'Ăn uống',
        muc_cu: '10.00',
        muc_moi: '12.00',
        thoidiem: FUTURE,
        hanh_dong: 'THEM',
      }, FAKE_CLIENT);
    }
  );
  assert.equal(sent.length, 2);
  assert.deepEqual(summary, {
    so_kdl_nhan: 2,
    so_dich_vu: 3,
    so_diem_tham_quan: 1,
    kdl_ten: ['KDL A', 'KDL B'],
  });
  const toA = sent.find((item) => item.kdl_ma === 'KDL000001');
  assert.match(toA.noidung, /Tour A1/);
  assert.match(toA.noidung, /Tour A2/);
  assert.match(toA.noidung, /Điểm A/);
  assert.match(toA.noidung, /12\.00%/);
  assert.match(toA.noidung, /10\.00%/);
  assert.ok(toA.ten.length <= 100);
  assert.ok(!/(KDL|NDV|DVKDL|DTQ)\d{3,}/.test(`${toA.ten}\n${toA.noidung}`));
});

test('11.6 KDL không có sản phẩm thuộc ngành thì không nhận thông báo', async () => {
  const sent = [];
  let summary = null;
  await withPatches(
    [
      [audienceModel, 'listAudience', async () => []],
      [notification, 'notifyKdl', async (payload) => {
        sent.push(payload);
      }],
    ],
    async () => {
      summary = await notifyService.notifyAudience('NDV000001', {
        ndv_ten: 'Ăn uống', muc_cu: null, muc_moi: '12.00', thoidiem: FUTURE, hanh_dong: 'THEM',
      }, FAKE_CLIENT);
    }
  );
  assert.equal(sent.length, 0);
  assert.equal(summary.so_kdl_nhan, 0);
});

test('11.7 Sửa mốc chưa hiệu lực được; mốc đã áp dụng bất biến (422)', async () => {
  await withPatches(
    feePatches([
      [feeModel, 'findMilestone', async () => ({ chua_hieu_luc: true })],
      [feeModel, 'updateChietKhau', async () => ({ pcks_thoidiem: FUTURE, pcks_phantram: '15.00' })],
      [notifyService, 'notifyAudience', async () => ({ so_kdl_nhan: 1 })],
    ]),
    async () => {
      const data = await nganhService.updateChietKhau(
        'NDV000001', FUTURE, { pcks_thoidiem: FUTURE, pcks_phantram: '15.00' }, 'SAN000001'
      );
      assert.equal(data.pcks_phantram, '15.00');
      assert.equal(data.so_kdl_nhan, 1);
    }
  );

  await withPatches(
    feePatches([[feeModel, 'findMilestone', async () => ({ chua_hieu_luc: false })]]),
    async () => {
      await assert.rejects(
        () => nganhService.updateChietKhau(
          'NDV000001', FUTURE, { pcks_thoidiem: FUTURE, pcks_phantram: '15.00' }, 'SAN000001'
        ),
        (err) => err.status === 422
      );
    }
  );
});

test('11.8 Hủy mốc chưa hiệu lực gửi thông báo HUY; mốc đã áp dụng không hủy được', async () => {
  let notifyCtx = null;
  await withPatches(
    feePatches([
      [feeModel, 'findMilestone', async () => ({ chua_hieu_luc: true })],
      [feeModel, 'deleteChietKhau', async () => ({ pcks_thoidiem: FUTURE, pcks_phantram: '12.50' })],
      [notifyService, 'notifyAudience', async (_ma, ctx) => {
        notifyCtx = ctx;
        return { so_kdl_nhan: 1 };
      }],
    ]),
    async () => {
      const data = await nganhService.removeChietKhau('NDV000001', FUTURE, 'SAN000001');
      assert.equal(data.deleted, true);
      assert.equal(data.so_kdl_nhan, 1);
    }
  );
  assert.equal(notifyCtx.hanh_dong, 'HUY');
  assert.equal(notifyCtx.muc_moi, null);
  assert.equal(notifyCtx.muc_cu, '10.00');

  await withPatches(
    feePatches([[feeModel, 'findMilestone', async () => ({ chua_hieu_luc: false })]]),
    async () => {
      await assert.rejects(
        () => nganhService.removeChietKhau('NDV000001', FUTURE, 'SAN000001'),
        (err) => err.status === 422
      );
    }
  );
});

test('11.9 Đơn hàng đã tạo không bị tính lại chiết khấu khi phí hiện hành đổi', async () => {
  const order = {
    hd_kdl_ma: 'HD000001', lt_ma: 'LT000001', lt_ten: 'Tour Hạ Long',
    lt_ngaybatdau: '2026-12-01', lt_ngayketthuc: '2026-12-02',
    hd_kdl_thoidiemlap: '2026-11-20T00:00:00.000Z', hd_kdl_ghichu: null,
    hd_kdl_tongtiendichvu: '100000.00', hd_kdl_tongtienchieckhaudv: '10000.00',
    hd_kdl_tongtienchieckhaudtq: '5000.00', hd_kdl_tongtienphuphi: '0.00',
    hd_kdl_tongtiengiamkdl: '0.00', hd_kdl_tongtiengiamsan: '0.00',
    hd_kdl_tongtienthanhtoan: '135000.00',
  };
  const sub = {
    kdl_ma: 'KDL000001', kdl_ten: 'KDL A',
    hdtkdl_tongtiendichvu: '100000.00', hdtkdl_tongtienchieckhaudv: '10000.00',
    hdtkdl_tongtienchieckhaudtq: '5000.00', hdtkdl_tienkdlthucnhan: '135000.00',
  };
  const line = {
    kdl_ma: 'KDL000001', loai: 'dich-vu', ma: 'DVKDL000001', ten: 'Tour A',
    dtv_ten: 'Người lớn', kgpvkdl_ten: 'Ca 1', ngay: '2026-12-01', gio: '08:00',
    soluong: '1', snapshot_dongia: '100000.00', snapshot_thanhtien: '100000.00',
    snapshot_chieckhau: '10000.00', pcks_phantram: '12.00',
  };
  const token = encodeEntitySlug(order.lt_ten, order.hd_kdl_ma);

  await withPatches(
    [
      [orderRead, 'findOwnedOrder', async () => ({ ...order })],
      [orderRead, 'listSubOrders', async () => [{ ...sub }]],
      [orderRead, 'listParentStatuses', async () => [{ ttd_ma: 'DA_THANH_TOAN', thoidiem: '2026-11-20T01:00:00.000Z', ghichu: null }]],
      [orderRead, 'listSubStatuses', async () => [{ kdl_ma: 'KDL000001', ttd_ma: 'DA_THANH_TOAN', thoidiem: '2026-11-20T01:00:00.000Z', ghichu: null }]],
      [orderRead, 'loadOrderLines', async () => [{ ...line }]],
      [orderRead, 'listBankInfos', async () => []],
      [ticketModel, 'listOrderTickets', async () => []],
      [incidentRefund, 'loadOrderExtras', async () => () => ({})],
    ],
    async () => {
      const data = await orderQuery.detail('KH000001', token);
      // Khách tuyệt đối không thấy phí chiết khấu Sàn hay phần KDL thực nhận.
      assert.equal('chiet_khau_dv' in data.tong, false);
      assert.equal('chiet_khau_dtq' in data.tong, false);
      assert.equal('tien_kdl_thuc_nhan' in data.don_con[0], false);
      assert.equal(data.don_con[0].items[0].dongia, '100000.00');
      assert.equal('pcks_phantram' in data.don_con[0].items[0], false);
    }
  );
});

test('11.10 Mọi truy vấn giá/đơn chỉ dùng mốc <= NOW(); đơn đọc từ snapshot', async () => {
  const sqls = [];
  await withPatches(
    [[db, 'query', async (sql) => {
      sqls.push(sql);
      return { rows: [], rowCount: 0 };
    }]],
    async () => {
      await itineraryProduct.findDichVuRate('DVKDL000001', 'DTV000001', 'KGP000001', '2026-12-01T00:00:00.000Z');
      await itineraryProduct.findDtqRate('DTQ000001', 'DTV000001', 'KGP000001', '2026-12-01T00:00:00.000Z');
      await orderRead.loadOrderLines('LT000001');
      await reviewModel.countNganhFee('NDV000001');
    }
  );

  const feeSqls = sqls.filter((sql) => /phichieckhausan/i.test(sql));
  assert.ok(feeSqls.length >= 4);
  for (const sql of feeSqls) {
    assert.match(sql, /pcks_thoidiem\s*<=\s*NOW\(\)/);
  }

  const orderSql = sqls.find((sql) => /ctlt_dvkdl_tongtienchieckhau/.test(sql));
  assert.ok(orderSql);
  assert.match(orderSql, /ctlt_dvkdl_dongia AS snapshot_dongia/);
  assert.match(orderSql, /ctlt_dvkdl_tongtienchieckhau AS snapshot_chieckhau/);
});

test('11.11 Ngành chỉ có mốc tương lai thì KDL không được gửi duyệt sản phẩm (422)', async () => {
  await withPatches(
    [
      [reviewModel, 'latestDvStatus', async () => null],
      [reviewModel, 'countKdlSepayDefault', async () => 1],
      [reviewModel, 'countKdlCancelPolicy', async () => 1],
      [reviewModel, 'countNganhFee', async () => 0],
    ],
    async () => {
      await assert.rejects(
        () => reviewSubmit.submit('dv', 'KDL000001', {
          dvkdl_ma: 'DVKDL000001', dvkdl_ten: 'Tour A', ndv_ma: 'NDV000001',
        }),
        (err) => err.status === 422 && /chiết khấu/.test(err.message)
      );
    }
  );
});

test('11.12 Không còn truy vấn giá nào lấy mốc mới nhất mà thiếu điều kiện thời gian', () => {
  const files = [
    'models/common/publicExploreModel.js',
    'models/common/publicDtqExploreModel.js',
    'models/common/publicDetailModel.js',
    'models/common/nganhDichVuReadModel.js',
    'models/kh/khSocialModel.js',
    'models/kh/khOrderReadModel.js',
    'models/kh/itineraryProductModel.js',
    'models/san/sanNganhChietKhauModel.js',
  ];
  for (const rel of files) {
    const content = fs.readFileSync(path.join(__dirname, '..', 'src', rel), 'utf8');
    const regex = /pcks_thoidiem\s+DESC/gi;
    let match = regex.exec(content);
    while (match) {
      const fromIdx = content.lastIndexOf('FROM phichieckhausan', match.index);
      const segment = content.slice(Math.max(0, fromIdx), match.index + 40);
      assert.match(
        segment,
        /pcks_thoidiem\s*(?:<=|>)\s*(?:COALESCE\(\s*\$1::timestamptz\s*,\s*NOW\(\)\s*\)|NOW\(\))/,
        `${rel} thiếu điều kiện thời gian cho mốc phí`
      );
      match = regex.exec(content);
    }
  }
});
