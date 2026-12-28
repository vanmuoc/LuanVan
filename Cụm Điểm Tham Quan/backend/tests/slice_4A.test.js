process.env.NODE_ENV = 'test';

/**
 * Gói 4A — Giỏ Lịch trình Đa KDL & Nhân bản Lịch trình ([KH-09], [KH-10], [KH-12]).
 * Mock tầng model để kiểm tra nghiệp vụ; test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const ltModel = require('../src/models/kh/lichTrinhModel');
const detailModel = require('../src/models/kh/chiTietLichTrinhModel');
const hoaDonModel = require('../src/models/kh/hoaDonKhModel');
const productModel = require('../src/models/kh/itineraryProductModel');
const service = require('../src/services/kh/lichTrinhService');
const cloneService = require('../src/services/kh/lichTrinhCloneService');
const itemService = require('../src/services/kh/lichTrinhItemService');
const { encodeEntitySlug, decodeEntitySlug } = require('../src/shared/utils/slugToken');

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

function fakeClient(captured) {
  return {
    query: async (sql) => {
      if (captured) captured.push(sql);
      return { rows: [], rowCount: 0 };
    },
    release: () => {},
  };
}

const KH_ID = 'KH000001';
const LT_ID = 'LT000009';
const LT_OPEN = {
  lt_ma: LT_ID,
  lt_ten: 'Chuyến miền Tây',
  lt_mota: null,
  lt_ngaybatdau: '2026-01-10',
  lt_ngayketthuc: '2026-01-12',
  lt_thoidiemtao: '2026-01-01T00:00:00.000Z',
  lt_thoidiemcapnhat: null,
  lt_dadat: false,
  kh_ma: KH_ID,
};

const DV_CONTEXT = {
  dvkdl_ma: 'DVKDL000001',
  dvkdl_ten: 'Tour chèo xuồng',
  ndv_ma: 'NDV000001',
  kdl_ma: 'KDL000001',
  kdl_ten: 'Làng Du lịch Mỹ Khánh',
  ttduyet_ma: 'DA_DUYET',
};

function rateOk(overrides = {}) {
  return {
    kgpvkdl_ma: 'KGP000001',
    kgpvkdl_ten: 'Ca sáng',
    kgpvkdl_batdau: '07:00:00',
    kgpvkdl_ketthuc: '11:00:00',
    kgpvkdl_trangthai: true,
    trong_ca: true,
    ngay: '2026-02-01',
    trong_tuong_lai: true,
    gia: '100000.00',
    pcks_phantram: '10.00',
    ...overrides,
  };
}

const ITEM_PAYLOAD = {
  dtv_ma: 'DTV000001',
  kgpvkdl_ma: 'KGP000001',
  thoidiemdukien: '2026-02-01T02:00:00.000Z',
  soluong: 3,
  ghichu: 'Đến sớm 15 phút',
};

function patchDetailHappy(captured) {
  return [
    [ltModel, 'findOwned', async () => ({ ...LT_OPEN })],
    [ltModel, 'refreshDates', async (ma, client) => {
      captured.refresh.push([ma, Boolean(client)]);
    }],
    [productModel, 'findDichVuContext', async () => ({ ...DV_CONTEXT })],
    [productModel, 'findDichVuRate', async () => rateOk()],
    [productModel, 'findDichVuStock', async () => ({ soluongton: 20 })],
    [detailModel, 'findDichVuItem', async () => null],
    [detailModel, 'insertDichVu', async (data) => {
      captured.insert.push(data);
    }],
    [db, 'connect', async () => fakeClient(captured.sql)],
  ];
}

test('4A.1 Tạo lịch trình: khóa khách rồi đếm, chặn khi đã đủ 10 lịch trình mở', async () => {
  const order = [];
  await withPatches(
    [
      [ltModel, 'lockCustomer', async (khMa) => {
        order.push(['lock', khMa]);
      }],
      [ltModel, 'countOpen', async (khMa) => {
        order.push(['count', khMa]);
        return 10;
      }],
      [ltModel, 'insert', async () => {
        order.push(['insert']);
        return {};
      }],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      await assert.rejects(
        () => service.create(KH_ID, { lt_ten: 'Lịch trình 11', lt_mota: null }),
        (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
      );
    }
  );
  assert.deepEqual(order, [['lock', KH_ID], ['count', KH_ID]]);
});

test('4A.2 Tạo lịch trình thành công: sinh mã LT, không lộ khóa kh_ma/lt_ma ra DTO', async () => {
  let saved = null;
  const result = await withPatches(
    [
      [ltModel, 'lockCustomer', async () => {}],
      [ltModel, 'countOpen', async () => 9],
      [ltModel, 'insert', async (data) => {
        saved = data;
        return { ...data, lt_ngaybatdau: null, lt_ngayketthuc: null, lt_thoidiemcapnhat: new Date(), lt_dadat: false };
      }],
      [db, 'connect', async () => fakeClient()],
    ],
    () => service.create(KH_ID, { lt_ten: 'Đà Lạt 3N2Đ', lt_mota: 'Gia đình' })
  );
  assert.equal(saved.kh_ma, KH_ID);
  assert.equal(saved.lt_ma, 'LT000001');
  assert.equal(saved.lt_ten, 'Đà Lạt 3N2Đ');
  assert.equal(result.lt_ten, 'Đà Lạt 3N2Đ');
  assert.equal(decodeEntitySlug(result.lt_token), 'LT000001');
  assert.equal(result.lt_ma, undefined);
  assert.equal(result.kh_ma, undefined);
  assert.deepEqual(result.chi_tiet, []);
});

test('4A.3 Lịch trình đã đặt (lt_dadat = TRUE): mọi thao tác sửa/xóa đều bị chặn 409', async () => {
  await withPatches(
    [
      [ltModel, 'findOwned', async () => ({ ...LT_OPEN, lt_dadat: true })],
      [ltModel, 'update', async () => assert.fail('không được cập nhật lịch trình đã đặt')],
      [ltModel, 'remove', async () => assert.fail('không được xóa lịch trình đã đặt')],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      const token = encodeEntitySlug(LT_OPEN.lt_ten, LT_ID);
      await assert.rejects(
        () => service.update(KH_ID, token, { lt_ten: 'Đổi tên', lt_mota: null }),
        (err) => err.status === 409 && err.code === 'CONFLICT'
      );
      await assert.rejects(
        () => service.remove(KH_ID, token),
        (err) => err.status === 409 && err.code === 'CONFLICT'
      );
    }
  );
});

test('4A.3b Lịch trình đã có hóa đơn: chặn xóa 409 với thông điệp rõ, không đụng bảng lichtrinh', async () => {
  await withPatches(
    [
      [ltModel, 'findOwned', async () => ({ ...LT_OPEN })],
      [hoaDonModel, 'existsByItinerary', async () => true],
      [ltModel, 'remove', async () => assert.fail('không được xóa lịch trình đã có hóa đơn')],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      await assert.rejects(
        () => service.remove(KH_ID, encodeEntitySlug(LT_OPEN.lt_ten, LT_ID)),
        (err) => err.status === 409 && err.code === 'CONFLICT' && /hóa đơn/.test(err.message)
      );
    }
  );
});

test('4A.4 Lịch trình không thuộc khách / token hỏng: trả 404, không lộ dữ liệu', async () => {
  await withPatches(
    [
      [ltModel, 'findOwned', async () => null],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      await assert.rejects(
        () => service.update(KH_ID, encodeEntitySlug('Khác', 'LT000404'), { lt_ten: 'X', lt_mota: null }),
        (err) => err.status === 404 && err.code === 'NOT_FOUND'
      );
      await assert.rejects(
        () => service.update(KH_ID, 'token-rac~abc', { lt_ten: 'X', lt_mota: null }),
        (err) => err.status === 404 && err.code === 'NOT_FOUND'
      );
    }
  );
});

test('4A.5 Thêm DV vào lịch trình: giá khách = net + phí sàn, chiết khấu tính trên net từng vé', async () => {
  const captured = { insert: [], refresh: [], sql: [] };
  const result = await withPatches([...patchDetailHappy(captured)], () =>
    service.addItem(KH_ID, encodeEntitySlug(LT_OPEN.lt_ten, LT_ID), 'dich-vu', encodeEntitySlug('Tour', 'DVKDL000001'), { ...ITEM_PAYLOAD })
  );
  assert.equal(captured.insert.length, 1);
  const row = captured.insert[0];
  assert.equal(row.lt_ma, LT_ID);
  assert.equal(row.dongia, '110000.00');
  assert.equal(row.thanhtien, '330000.00');
  assert.equal(row.tongtienchieckhau, '30000.00');
  assert.equal(row.ghichu, 'Đến sớm 15 phút');
  assert.deepEqual(captured.refresh, [[LT_ID, true]]);
  assert.equal(decodeEntitySlug(result.item_token).includes('DVKDL000001'), true);
});

test('4A.6 Sáu kiểm tra khi thêm chi tiết: từ chối đúng từng nhánh 422', async () => {
  const cases = [
    ['chưa duyệt', [[productModel, 'findDichVuContext', async () => ({ ...DV_CONTEXT, ttduyet_ma: 'CHUA_DUYET' })]], 'chưa được duyệt'],
    ['không có cặp khung giờ', [[productModel, 'findDichVuRate', async () => null]], 'Khung giờ phục vụ không thuộc'],
    ['ca tạm ngưng', [[productModel, 'findDichVuRate', async () => rateOk({ kgpvkdl_trangthai: false })]], 'tạm ngưng'],
    ['ngoài ca', [[productModel, 'findDichVuRate', async () => rateOk({ trong_ca: false })]], 'phải nằm trong ca 07:00 - 11:00'],
    ['quá khứ', [[productModel, 'findDichVuRate', async () => rateOk({ trong_tuong_lai: false })]], 'phải sau thời điểm hiện tại'],
    ['chưa mở tồn', [[productModel, 'findDichVuStock', async () => null]], 'chưa được mở bán'],
    ['không đủ tồn', [[productModel, 'findDichVuStock', async () => ({ soluongton: 2 })]], 'chỉ còn 2 vé'],
    ['chưa có giá', [[productModel, 'findDichVuRate', async () => rateOk({ gia: null })]], 'chưa có giá'],
  ];
  for (const [label, patches, message] of cases) {
    const captured = { insert: [], refresh: [], sql: [] };
    await withPatches(
      [...patchDetailHappy(captured), ...patches],
      async () => {
        await assert.rejects(
          () =>
            service.addItem(
              KH_ID,
              encodeEntitySlug(LT_OPEN.lt_ten, LT_ID),
              'dich-vu',
              encodeEntitySlug('Tour', 'DVKDL000001'),
              { ...ITEM_PAYLOAD }
            ),
          (err) => err.status === 422 && err.code === 'VALIDATION_ERROR' && err.message.includes(message),
          label
        );
      }
    );
    assert.equal(captured.insert.length, 0, `${label}: không được ghi chi tiết`);
  }
});

test('4A.7 Thêm trùng mục (cùng vé + cùng khung giờ) bị chặn 409; loại mục lạ 422', async () => {
  const captured = { insert: [], refresh: [], sql: [] };
  await withPatches(
    [...patchDetailHappy(captured), [detailModel, 'findDichVuItem', async () => ({ dvkdl_ma: 'DVKDL000001' })]],
    async () => {
      await assert.rejects(
        () =>
          service.addItem(KH_ID, encodeEntitySlug(LT_OPEN.lt_ten, LT_ID), 'dich-vu', encodeEntitySlug('Tour', 'DVKDL000001'), { ...ITEM_PAYLOAD }),
        (err) => err.status === 409
      );
    }
  );
  await withPatches([[db, 'connect', async () => fakeClient()]], async () => {
    await assert.rejects(
      () => service.addItem(KH_ID, 'x', 'khach-san', 'y', { ...ITEM_PAYLOAD }),
      (err) => err.status === 422
    );
  });
  assert.equal(captured.insert.length, 0);
});

test('4A.8 Sửa mục: xóa dòng cũ + ghi dòng mới và tính lại ngày; trùng khung giờ mới 409', async () => {
  const captured = { insert: [], removed: [], refresh: [], sql: [] };
  const oldToken = itemService.itemTokenOf({
    loai: 'dich-vu',
    ma: 'DVKDL000001',
    dtv_ma: 'DTV000001',
    kgpvkdl_ma: 'KGP000001',
    thoidiem_key: '2026-02-01T02:00:00.000Z',
    ten: 'Tour chèo xuồng',
  });
  const base = [
    [ltModel, 'findOwned', async () => ({ ...LT_OPEN })],
    [ltModel, 'refreshDates', async (ma) => captured.refresh.push(ma)],
    [productModel, 'findDichVuContext', async () => ({ ...DV_CONTEXT })],
    [productModel, 'findDichVuRate', async () => rateOk()],
    [productModel, 'findDichVuStock', async () => ({ soluongton: 20 })],
    [detailModel, 'findDichVuItem', async (key) => {
      if (key.thoidiem === '2026-02-01T02:00:00.000Z') return { dvkdl_ma: 'DVKDL000001' };
      return null;
    }],
    [detailModel, 'removeDichVu', async (key) => captured.removed.push(key)],
    [detailModel, 'insertDichVu', async (data) => captured.insert.push(data)],
    [db, 'connect', async () => fakeClient(captured.sql)],
  ];
  await withPatches(base, () =>
    service.updateItem(KH_ID, encodeEntitySlug(LT_OPEN.lt_ten, LT_ID), 'dich-vu', oldToken, {
      ...ITEM_PAYLOAD,
      soluong: 5,
      thoidiemdukien: '2026-02-01T03:00:00.000Z',
    })
  );
  assert.equal(captured.removed.length, 1);
  assert.equal(captured.insert[0].soluong, 5);
  assert.equal(captured.insert[0].thanhtien, '550000.00');
  assert.deepEqual(captured.refresh, [LT_ID]);

  // Trùng khung giờ với mục khác (khác khóa cũ) -> 409
  await withPatches(
    [...base, [detailModel, 'findDichVuItem', async (key) => (
      key.thoidiem === '2026-02-01T02:00:00.000Z' ? { dvkdl_ma: 'DVKDL000001' } : { ok: 1 }
    )]],
    async () => {
      await assert.rejects(
        () =>
          service.updateItem(KH_ID, encodeEntitySlug(LT_OPEN.lt_ten, LT_ID), 'dich-vu', oldToken, {
            ...ITEM_PAYLOAD,
            thoidiemdukien: '2026-02-01T04:00:00.000Z',
          }),
        (err) => err.status === 409
      );
    }
  );
});

test('4A.9 Xóa mục: xóa đúng khóa ghép 5 cột và tính lại ngày lịch trình', async () => {
  const captured = { removed: [], refresh: [] };
  const token = itemService.itemTokenOf({
    loai: 'diem-tham-quan',
    ma: 'DTQ000001',
    dtv_ma: 'DTV000002',
    kgpvkdl_ma: 'KGP000002',
    thoidiem_key: '2026-02-03T05:00:00.000Z',
    ten: 'Cầu Cần Thơ',
  });
  await withPatches(
    [
      [ltModel, 'findOwned', async () => ({ ...LT_OPEN })],
      [ltModel, 'refreshDates', async (ma) => captured.refresh.push(ma)],
      [detailModel, 'findDtqItem', async () => ({ dtq_ma: 'DTQ000001' })],
      [detailModel, 'removeDtq', async (key) => captured.removed.push(key)],
      [db, 'connect', async () => fakeClient()],
    ],
    () => service.removeItem(KH_ID, encodeEntitySlug(LT_OPEN.lt_ten, LT_ID), 'diem-tham-quan', token)
  );
  assert.equal(captured.removed.length, 1);
  assert.deepEqual(
    {
      lt_ma: captured.removed[0].lt_ma,
      ma: captured.removed[0].ma,
      dtv_ma: captured.removed[0].dtv_ma,
      kgpvkdl_ma: captured.removed[0].kgpvkdl_ma,
      thoidiem: captured.removed[0].thoidiem,
    },
    {
      lt_ma: LT_ID,
      ma: 'DTQ000001',
      dtv_ma: 'DTV000002',
      kgpvkdl_ma: 'KGP000002',
      thoidiem: '2026-02-03T05:00:00.000Z',
    }
  );
  assert.deepEqual(captured.refresh, [LT_ID]);
});

test('4A.10 Nhân bản: tịnh tiến ngày theo ngày bắt đầu mới, giữ mục hợp lệ và báo rõ mục bị bỏ', async () => {
  const captured = { insertLt: [], insertDv: [], refresh: [] };
  const src = { ...LT_OPEN, lt_ma: LT_ID, lt_dadat: true, lt_ngaybatdau: '2026-01-10', lt_ngayketthuc: '2026-01-12' };
  const result = await withPatches(
    [
      [ltModel, 'findOwned', async () => ({ ...src })],
      [ltModel, 'lockCustomer', async () => {}],
      [ltModel, 'countOpen', async () => 3],
      [ltModel, 'insert', async (data) => {
        captured.insertLt.push(data);
        return { ...data };
      }],
      [ltModel, 'refreshDates', async (ma) => captured.refresh.push(ma)],
      [detailModel, 'listDichVuByLts', async () => [
        {
          loai: 'dich-vu',
          lt_ma: LT_ID,
          ma: 'DVKDL000001',
          dtv_ma: 'DTV000001',
          kgpvkdl_ma: 'KGP000001',
          thoidiem_key: '2026-01-10T02:00:00.000000Z',
          ngay_vn: '2026-01-10',
          gio: '09:00',
          soluong: 2,
          ghichu: null,
          ten: 'Tour chèo xuồng',
        },
      ]],
      [detailModel, 'listDtqByLts', async () => [
        {
          loai: 'diem-tham-quan',
          lt_ma: LT_ID,
          ma: 'DTQ000001',
          dtv_ma: 'DTV000002',
          kgpvkdl_ma: 'KGP000002',
          thoidiem_key: '2026-01-12T05:00:00.000000Z',
          ngay_vn: '2026-01-12',
          gio: '12:00',
          soluong: 1,
          ghichu: null,
          ten: 'Cầu Cần Thơ',
        },
      ]],
      [productModel, 'findDichVuContext', async () => ({ ...DV_CONTEXT })],
      [productModel, 'findDichVuRate', async () => rateOk({ ngay: '2026-02-01' })],
      [productModel, 'findDichVuStock', async (ma, dtv, kgp, ngay) => {
        assert.equal(ngay, '2026-02-01');
        return { soluongton: 10 };
      }],
      [productModel, 'findDtqContext', async () => ({ ttduyet_ma: 'CHUA_DUYET' })],
      [detailModel, 'findDichVuItem', async () => null],
      [detailModel, 'insertDichVu', async (data) => captured.insertDv.push(data)],
      [db, 'connect', async () => fakeClient()],
    ],
    () => cloneService.clone(KH_ID, encodeEntitySlug(src.lt_ten, LT_ID), { ngay_bat_dau_moi: '2026-02-01' })
  );
  assert.equal(captured.insertLt.length, 1);
  assert.equal(captured.insertLt[0].lt_ten, 'Chuyến miền Tây (bản sao)');
  assert.equal(captured.insertDv.length, 1);
  assert.equal(captured.insertDv[0].thoidiemdukien, '2026-02-01T02:00:00.000Z');
  assert.deepEqual(captured.refresh, [captured.insertLt[0].lt_ma]);
  assert.equal(result.so_luong_giu, 1);
  assert.equal(result.bo_qua.length, 1);
  assert.equal(result.bo_qua[0].loai, 'diem-tham-quan');
  assert.match(result.bo_qua[0].ly_do, /chưa được duyệt/);
  assert.equal(decodeEntitySlug(result.lt_token), captured.insertLt[0].lt_ma);
});

test('4A.11 Nhân bản khi đã đủ 10 lịch trình mở: chặn 422, không tạo bản ghi', async () => {
  let inserted = false;
  await withPatches(
    [
      [ltModel, 'findOwned', async () => ({ ...LT_OPEN, lt_dadat: true })],
      [ltModel, 'lockCustomer', async () => {}],
      [ltModel, 'countOpen', async () => 10],
      [ltModel, 'insert', async () => {
        inserted = true;
        return {};
      }],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      await assert.rejects(
        () => cloneService.clone(KH_ID, encodeEntitySlug(LT_OPEN.lt_ten, LT_ID), { ngay_bat_dau_moi: '2026-02-01' }),
        (err) => err.status === 422
      );
    }
  );
  assert.equal(inserted, false);
});

test('4A.12 SQL mô hình: tra tồn đúng thứ tự khóa PK & cập nhật ngày MIN/MAX trên cả 2 bảng chi tiết', async () => {
  const sqls = [];
  await withPatches(
    [[db, 'query', async (sql) => {
      sqls.push(sql);
      return { rows: [] };
    }]],
    async () => {
      await productModel.findDichVuStock('DVKDL000001', 'DTV000001', 'KGP000001', '2026-02-01');
      await productModel.findDtqStock('DTQ000001', 'DTV000002', 'KGP000002', '2026-02-01');
      await ltModel.refreshDates(LT_ID);
    }
  );
  assert.match(sqls[0], /WHERE dvkdl_ma = \$1 AND dtv_ma = \$2 AND kgpvkdl_ma = \$3 AND dvkdlton_ngay = \$4::date/);
  assert.match(sqls[1], /WHERE dtq_ma = \$1 AND dtv_ma = \$2 AND kgpvkdl_ma = \$3 AND dtqton_ngay = \$4::date/);
  assert.match(sqls[2], /lt_ngaybatdau = s\.ngay_min/);
  assert.match(sqls[2], /chitietlichtrinh_dvkdl/);
  assert.match(sqls[2], /chitietlichtrinh_dtq/);
});

test('4A.13 HTTP: bắt buộc đăng nhập KH, cô lập vai trò và truyền đúng kh_ma từ JWT', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const khToken = jwt.sign({ role: 'KH', kh_ma: KH_ID }, env.JWT_SECRET);
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000001' }, env.JWT_SECRET);
  const calls = [];
  const dvSlug = encodeEntitySlug('Tour chèo xuồng', 'DVKDL000001');
  try {
    await withPatches(
      [
        [service, 'list', async (khMa) => {
          calls.push(['list', khMa]);
          return [{ lt_token: 'tok', lt_ten: 'A', chi_tiet: [] }];
        }],
        [service, 'create', async (khMa, body) => {
          calls.push(['create', khMa, body.lt_ten]);
          return { lt_token: 'tok', lt_ten: body.lt_ten };
        }],
        [service, 'addItem', async (khMa, ltToken, loai, slug, body) => {
          calls.push(['add', khMa, ltToken, loai, slug, body.soluong]);
          return { lt_token: ltToken, item_token: 'item' };
        }],
        [service, 'update', async (khMa, ltToken, body) => {
          calls.push(['update', khMa, ltToken, body.lt_ten]);
          return { lt_token: ltToken, lt_ten: body.lt_ten };
        }],
        [service, 'remove', async (khMa, ltToken) => {
          calls.push(['remove', khMa, ltToken]);
          return { da_xoa: true };
        }],
        [service, 'updateItem', async (khMa, ltToken, loai, itemToken, body) => {
          calls.push(['updateItem', khMa, ltToken, loai, itemToken, body.soluong]);
          return { lt_token: ltToken, item_token: itemToken };
        }],
        [service, 'removeItem', async (khMa, ltToken, loai, itemToken) => {
          calls.push(['removeItem', khMa, ltToken, loai, itemToken]);
          return { da_xoa: true };
        }],
        [cloneService, 'clone', async (khMa, ltToken, body) => {
          calls.push(['clone', khMa, ltToken, body.ngay_bat_dau_moi]);
          return { lt_token: 'new', so_luong_giu: 0, bo_qua: [] };
        }],
      ],
      async () => {
        assert.equal((await fetch(`${base}/kh/lich-trinh`)).status, 401);
        assert.equal(
          (await fetch(`${base}/kh/lich-trinh`, { headers: { Authorization: `Bearer ${kdlToken}` } })).status,
          403
        );
        const headers = { Authorization: `Bearer ${khToken}`, 'Content-Type': 'application/json' };
        assert.equal((await fetch(`${base}/kh/lich-trinh`, { headers })).status, 200);

        const createRes = await fetch(`${base}/kh/lich-trinh`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ lt_ten: 'Lịch trình mới', lt_mota: 'Mô tả' }),
        });
        assert.equal(createRes.status, 201);

        const invalidRes = await fetch(`${base}/kh/lich-trinh`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ lt_mota: 'Thiếu tên' }),
        });
        assert.equal(invalidRes.status, 422);

        const addRes = await fetch(`${base}/kh/lich-trinh/tok/chi-tiet/dich-vu/${encodeURIComponent(dvSlug)}`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            dtv_ma: 'DTV000001',
            kgpvkdl_ma: 'KGP000001',
            thoidiemdukien: '2026-02-01T02:00:00.000Z',
            soluong: 2,
          }),
        });
        assert.equal(addRes.status, 201);

        const cloneRes = await fetch(`${base}/kh/lich-trinh/tok/nhan-ban`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ ngay_bat_dau_moi: '2026-02-01' }),
        });
        assert.equal(cloneRes.status, 201);

        const patchLt = await fetch(`${base}/kh/lich-trinh/tok`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ lt_ten: 'Đổi tên', lt_mota: null }),
        });
        assert.equal(patchLt.status, 200);

        const patchItem = await fetch(`${base}/kh/lich-trinh/tok/chi-tiet/dich-vu/item-token`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ thoidiemdukien: '2026-02-01T03:00', soluong: 3, ghichu: 'x' }),
        });
        assert.equal(patchItem.status, 200);

        const delItem = await fetch(`${base}/kh/lich-trinh/tok/chi-tiet/dich-vu/item-token`, {
          method: 'DELETE',
          headers,
        });
        assert.equal(delItem.status, 200);

        const delLt = await fetch(`${base}/kh/lich-trinh/tok`, { method: 'DELETE', headers });
        assert.equal(delLt.status, 200);
      }
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  assert.deepEqual(calls, [
    ['list', KH_ID],
    ['create', KH_ID, 'Lịch trình mới'],
    ['add', KH_ID, 'tok', 'dich-vu', dvSlug, 2],
    ['clone', KH_ID, 'tok', '2026-02-01'],
    ['update', KH_ID, 'tok', 'Đổi tên'],
    ['updateItem', KH_ID, 'tok', 'dich-vu', 'item-token', 3],
    ['removeItem', KH_ID, 'tok', 'dich-vu', 'item-token'],
    ['remove', KH_ID, 'tok'],
  ]);
});

test('4A.15 Đổi đối tượng vé/khung giờ của mục: kiểm tra trùng theo khóa mới, không để lỗi PK 500', async () => {
  const captured = { insert: [], removed: [], finds: [] };
  const oldToken = itemService.itemTokenOf({
    loai: 'dich-vu',
    ma: 'DVKDL000001',
    dtv_ma: 'DTV000001',
    kgpvkdl_ma: 'KGP000001',
    thoidiem_key: '2026-02-01T02:00:00.000Z',
    ten: 'Tour chèo xuồng',
  });
  await withPatches(
    [
      [ltModel, 'findOwned', async () => ({ ...LT_OPEN })],
      [ltModel, 'refreshDates', async () => {}],
      [productModel, 'findDichVuContext', async () => ({ ...DV_CONTEXT })],
      [productModel, 'findDichVuRate', async () => rateOk({ kgpvkdl_ma: 'KGP000002' })],
      [productModel, 'findDichVuStock', async () => ({ soluongton: 20 })],
      [detailModel, 'findDichVuItem', async (key) => {
        captured.finds.push(key);
        return { dvkdl_ma: 'DVKDL000001' };
      }],
      [detailModel, 'removeDichVu', async (key) => captured.removed.push(key)],
      [detailModel, 'insertDichVu', async (data) => captured.insert.push(data)],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      await assert.rejects(
        () =>
          service.updateItem(KH_ID, encodeEntitySlug(LT_OPEN.lt_ten, LT_ID), 'dich-vu', oldToken, {
            ...ITEM_PAYLOAD,
            dtv_ma: 'DTV000002',
            kgpvkdl_ma: 'KGP000002',
          }),
        (err) => err.status === 409
      );
    }
  );
  // Lần 1 tra khóa cũ (để xác nhận mục tồn tại), lần 2 phải tra theo khóa MỚI để bắt trùng.
  assert.equal(captured.finds.length, 2);
  assert.equal(captured.finds[1].dtv_ma, 'DTV000002');
  assert.equal(captured.finds[1].kgpvkdl_ma, 'KGP000002');
  assert.equal(captured.removed.length, 0);
  assert.equal(captured.insert.length, 0);
});

test('4A.14 Danh sách: gộp DV + DTQ, sắp theo thời điểm, tính tạm tính và slug không lộ mã gốc', async () => {
  const base = {
    lt_ma: LT_ID,
    dtv_ma: 'DTV000001',
    kgpvkdl_ma: 'KGP000001',
    dtv_ten: 'Người lớn',
    kgpvkdl_ten: 'Ca sáng',
    gio_bat_dau: '07:00:00',
    gio_ket_thuc: '11:00:00',
    soluong: '2',
    dongia: '110000.00',
    tongtienchieckhau: '20000.00',
    ghichu: null,
    kdl_ma: 'KDL000001',
    kdl_ten: 'Làng Du lịch Mỹ Khánh',
  };
  const rows = [
    {
      ...LT_OPEN,
      lt_ngaybatdau: '2026-01-10',
      lt_ngayketthuc: '2026-01-12',
    },
  ];
  const data = await withPatches(
    [
      [ltModel, 'listOpen', async () => rows],
      [detailModel, 'listDichVuByLts', async () => [
        {
          ...base,
          loai: 'dich-vu',
          ma: 'DVKDL000001',
          ten: 'Tour chèo xuồng',
          thoidiem_key: '2026-01-11T02:00:00.000000Z',
          ngay_vn: '2026-01-11',
          gio: '09:00',
          thanhtien: '220000.00',
        },
        {
          ...base,
          loai: 'dich-vu',
          ma: 'DVKDL000002',
          ten: 'Lớp nấu ăn',
          thoidiem_key: '2026-01-12T02:00:00.000000Z',
          ngay_vn: '2026-01-12',
          gio: '09:00',
          thanhtien: '100000.00',
        },
      ]],
      [detailModel, 'listDtqByLts', async () => [
        {
          ...base,
          loai: 'diem-tham-quan',
          ma: 'DTQ000001',
          ten: 'Cầu Cần Thơ',
          thoidiem_key: '2026-01-10T05:00:00.000000Z',
          ngay_vn: '2026-01-10',
          gio: '12:00',
          thanhtien: '50000.00',
        },
      ]],
    ],
    () => service.list(KH_ID)
  );

  assert.equal(data.length, 1);
  const lt = data[0];
  assert.equal(lt.so_luong, 3);
  assert.equal(lt.tong_tien, '370000.00');
  assert.equal(lt.lt_ma, undefined);
  assert.equal(decodeEntitySlug(lt.lt_token), LT_ID);

  assert.deepEqual(
    lt.chi_tiet.map((item) => item.loai),
    ['diem-tham-quan', 'dich-vu', 'dich-vu']
  );
  const first = lt.chi_tiet[0];
  assert.equal(decodeEntitySlug(first.slug), 'DTQ000001');
  assert.equal(decodeEntitySlug(first.kdl_slug), 'KDL000001');
  assert.equal(decodeEntitySlug(first.item_token).includes('DTQ000001'), true);
  assert.equal(first.gio_bat_dau, '07:00');
  assert.equal(first.gio, '12:00');
  assert.equal(first.ngay, '2026-01-10');
  assert.equal(first.soluong, 2);
  assert.equal(first.dongia, '110000.00');
  assert.equal(first.thanhtien, '50000.00');
  // Khách không nhận phí chiết khấu Sàn trong dữ liệu lịch trình.
  assert.equal('tongtienchieckhau' in first, false);
});
