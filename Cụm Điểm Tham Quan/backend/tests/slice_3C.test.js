process.env.NODE_ENV = 'test';

/**
 * Gói 3C — Mã giảm giá KDL, Mã giảm giá Sàn & Kho săn lưu Voucher (KDL-12/SAN-08/KH-08).
 * Mock tầng model để kiểm tra nghiệp vụ; test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const kdlModel = require('../src/models/kdl/kdlVoucherModel');
const sanModel = require('../src/models/san/sanVoucherModel');
const khModel = require('../src/models/kh/khVoucherWalletModel');
const kdlService = require('../src/services/kdl/kdlVoucherService');
const sanService = require('../src/services/san/sanVoucherService');
const khService = require('../src/services/kh/khVoucherWalletService');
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

const KDL_ID = 'KDL000001';
const SAN_ID = 'STMDTDL000001';
const KH_ID = 'KH000001';

const KDL_PAYLOAD = {
  mgg_kdl_ten: 'Giảm 10% vé cáp treo',
  mgg_kdl_mota: 'Áp dụng cho mọi khung giờ',
  mgg_kdl_hinhanh: null,
  mgg_kdl_thoigianbatdau: '2026-12-26T08:00:00+07:00',
  mgg_kdl_thoigianketthuc: '2026-12-28T08:00:00+07:00',
  mgg_kdl_soluongconlai: 50,
  mgg_kdl_phantram: '10.00',
  mgg_kdl_sotiengiamtoidamoilan: '50000.00',
  mgg_kdl_trangthai: true,
};

const SAN_ROW = {
  ma: 'MGGSAN000001', ten: 'Voucher sàn 15%', mota: 'Toàn sàn', hinhanh: null, video: null,
  phantram: '15.00', giatri_don_toi_thieu: '200000.00', so_tien_giam_toi_da: null,
  soluongconlai: 100, batdau: '2026-12-26T00:00:00.000Z', ketthuc: '2026-12-31T00:00:00.000Z',
  kdl_ten: null, kdl_ma: null,
};

const KDL_VOUCHER_ROW = {
  ma: 'MGGKDL000001', ten: 'Voucher KDL 10%', mota: 'Của KDL', hinhanh: null, video: null,
  phantram: '10.00', giatri_don_toi_thieu: null, so_tien_giam_toi_da: '50000.00',
  soluongconlai: 20, batdau: '2026-12-26T00:00:00.000Z', ketthuc: '2026-12-30T00:00:00.000Z',
  kdl_ten: 'Làng Du lịch Mỹ Khánh', kdl_ma: KDL_ID,
};

test('3C.1 KDL tạo mã: tự tính tổng số GIỜ và gửi thông báo cho khách đang theo dõi KDL', async () => {
  let inserted = null;
  const captured = [];
  await withPatches(
    [
      [kdlModel, 'insert', async (data) => {
        inserted = data;
        return { ...data, mgg_kdl_ma: data.mgg_kdl_ma };
      }],
      [kdlModel, 'followerKh', async (kdlMa, client) => {
        assert.equal(kdlMa, KDL_ID);
        assert.ok(client);
        return [{ kh_ma: 'KH000001' }, { kh_ma: 'KH000002' }];
      }],
      [db, 'connect', async () => fakeClient(captured)],
    ],
    async () => {
      const res = await kdlService.createVoucher(KDL_ID, { ...KDL_PAYLOAD });
      assert.equal(res.mgg_kdl_ma, 'MGGKDL000001');
    }
  );
  assert.equal(inserted.mgg_kdl_tongthoigian, 48);
  assert.equal(inserted.kdl_ma, KDL_ID);
  assert.equal(captured.filter((sql) => sql.includes('INSERT INTO thongbao_kh ')).length, 2);
});

test('3C.2 KDL tắt mã: thông báo cho đúng những khách đã lưu mã', async () => {
  const captured = [];
  let saverAsked = null;
  await withPatches(
    [
      [kdlModel, 'findOwned', async () => ({ ...KDL_PAYLOAD, mgg_kdl_ma: 'MGGKDL000001', mgg_kdl_trangthai: true })],
      [kdlModel, 'update', async (ma, kdlMa, data) => ({
        ...data, mgg_kdl_ma: ma, kdl_ma: kdlMa, mgg_kdl_trangthai: false,
      })],
      [kdlModel, 'saverKh', async (ma) => {
        saverAsked = ma;
        return [{ kh_ma: 'KH000009' }];
      }],
      [db, 'connect', async () => fakeClient(captured)],
    ],
    async () => {
      const res = await kdlService.updateVoucher(KDL_ID, 'MGGKDL000001', {
        ...KDL_PAYLOAD,
        mgg_kdl_trangthai: false,
      });
      assert.equal(res.mgg_kdl_trangthai, false);
    }
  );
  assert.equal(saverAsked, 'MGGKDL000001');
  assert.equal(captured.filter((sql) => sql.includes('INSERT INTO thongbao_kh ')).length, 1);
});

test('3C.3 Sàn tạo mã: chỉ gửi thông báo toàn sàn khi bật cờ thong_bao_toan_san', async () => {
  const run = async (flag) => {
    const captured = [];
    await withPatches(
      [
        [sanModel, 'insert', async (data) => ({ ...data })],
        [sanModel, 'allKh', async () => [{ kh_ma: 'KH000001' }, { kh_ma: 'KH000002' }]],
        [db, 'connect', async () => fakeClient(captured)],
      ],
      async () => {
        await sanService.createVoucher(SAN_ID, {
          mgg_san_ten: 'Voucher sàn', mgg_san_mota: 'Mô tả', mgg_san_hinhanh: null,
          mgg_san_video: null, mgg_san_thoidiembatdau: '2026-12-26T08:00:00+07:00',
          mgg_san_thoidiemketthuc: '2026-12-31T08:00:00+07:00', mgg_san_soluongconlai: 10,
          mgg_san_phantramgiam: '15.00', mgg_san_giatridontoithieu: '200000.00',
          mgg_san_trangthai: true, thong_bao_toan_san: flag,
        });
      }
    );
    return captured.filter((sql) => sql.includes('INSERT INTO thongbao_kh ')).length;
  };
  assert.equal(await run(true), 2);
  assert.equal(await run(false), 0);
});

test('3C.4 Lưu voucher: giải mã token, chặn mã hết hiệu lực và loại voucher sai', async () => {
  const token = encodeEntitySlug('Voucher sàn 15%', 'MGGSAN000001');
  let saved = null;
  await withPatches(
    [
      [khModel, 'findActiveSan', async () => ({ ...SAN_ROW })],
      [khModel, 'saveSan', async (ma, khMa) => {
        saved = { ma, khMa };
      }],
    ],
    async () => {
      const res = await khService.save(KH_ID, 'san', token);
      assert.equal(res.saved, true);
    }
  );
  assert.deepEqual(saved, { ma: 'MGGSAN000001', khMa: KH_ID });

  await withPatches([[khModel, 'findActiveSan', async () => null]], async () => {
    await assert.rejects(
      () => khService.save(KH_ID, 'san', token),
      (err) => err.status === 404 && err.code === 'NOT_FOUND'
    );
  });
  await assert.rejects(
    () => khService.save(KH_ID, 'khong-hop-le', token),
    (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
  );
  await assert.rejects(
    () => khService.save(KH_ID, 'san', 'token~hong'),
    (err) => err.status === 404
  );
});

test('3C.5 Kho voucher: dọn mã hết hiệu lực, gửi thông báo và trả danh sách đã lưu', async () => {
  const captured = [];
  let purged = false;
  await withPatches(
    [
      [khModel, 'listInvalidSan', async () => [{ mgg_san_ten: 'Mã cũ' }]],
      [khModel, 'listInvalidKdl', async () => []],
      [khModel, 'deleteInvalidSan', async () => {
        purged = true;
      }],
      [khModel, 'deleteInvalidKdl', async () => {}],
      [khModel, 'listSavedSan', async (khMa, limit, offset) => [{ ...SAN_ROW }]],
      [khModel, 'listSavedKdl', async (khMa, limit, offset) => [{ ...KDL_VOUCHER_ROW }]],
      [khModel, 'countSavedSan', async () => 1],
      [khModel, 'countSavedKdl', async () => 1],
      [db, 'query', async (sql) => {
        captured.push(sql);
        return { rows: [], rowCount: 0 };
      }],
      [db, 'connect', async () => fakeClient(captured)],
    ],
    async () => {
      const san = await khService.listWallet(KH_ID, { loai: 'san', page: '1', pageSize: '12' });
      assert.equal(san.loai, 'san');
      assert.equal(san.items.length, 1);
      assert.equal(san.items[0].da_luu, true);
      assert.ok(!('ma' in san.items[0]));
      assert.equal(decodeEntitySlug(san.items[0].voucher_token), 'MGGSAN000001');
      assert.deepEqual(san.meta, { page: 1, pageSize: 12, total: 1, totalPages: 1 });
      assert.deepEqual(san.so_luong, { san: 1, kdl: 1 });

      const kdl = await khService.listWallet(KH_ID, { loai: 'kdl' });
      assert.equal(kdl.loai, 'kdl');
      assert.ok(!('kdl_ma' in kdl.items[0]));
      assert.equal(decodeEntitySlug(kdl.items[0].kdl_slug), KDL_ID);
    }
  );
  assert.equal(purged, true);
  assert.ok(captured.some((sql) => sql.includes('INSERT INTO thongbao_kh ')));
});

test('3C.6 Trang săn voucher công khai: ẩn mã gốc, đánh dấu đã lưu theo tài khoản KH', async () => {
  await withPatches(
    [
      [khModel, 'listActiveSan', async () => [{ ...SAN_ROW }]],
      [khModel, 'listActiveKdl', async () => [{ ...KDL_VOUCHER_ROW }]],
      [khModel, 'savedSanIds', async () => ['MGGSAN000001']],
      [khModel, 'savedKdlIds', async () => []],
    ],
    async () => {
      const res = await khService.listPublic(KH_ID);
      assert.equal(res.san[0].da_luu, true);
      assert.equal(res.kdl[0].da_luu, false);
      assert.equal(decodeEntitySlug(res.san[0].voucher_token), 'MGGSAN000001');
      assert.ok(!('ma' in res.kdl[0]) && !('kdl_ma' in res.kdl[0]) && !('stmdtdl_ma' in res.san[0]));
    }
  );
  await withPatches(
    [
      [khModel, 'listActiveSan', async () => [{ ...SAN_ROW }]],
      [khModel, 'listActiveKdl', async () => []],
    ],
    async () => {
      const res = await khService.listPublic(null);
      assert.equal(res.san[0].da_luu, false);
    }
  );
});

test('3C.8 SQL dọn kho dùng NOT (...) đúng thứ tự ưu tiên để mã hết hạn không bị bỏ sót', async () => {
  const captured = [];
  await withPatches(
    [
      [db, 'query', async (sql) => {
        captured.push(sql);
        return { rows: [] };
      }],
    ],
    async () => {
      await khModel.listInvalidSan(KH_ID);
      await khModel.listInvalidKdl(KH_ID);
      await khModel.deleteInvalidSan(KH_ID, fakeClient(captured));
      await khModel.deleteInvalidKdl(KH_ID, fakeClient(captured));
    }
  );
  assert.ok(captured.some((sql) => sql.includes('NOT (v.mgg_san_trangthai = TRUE')));
  assert.ok(captured.some((sql) => sql.includes('NOT (v.mgg_kdl_trangthai = TRUE')));
});

test('3C.7 HTTP: công khai xem voucher, kho mã bắt buộc KH, route KDL/Sàn cô lập theo vai trò', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const khToken = jwt.sign({ role: 'KH', kh_ma: KH_ID }, env.JWT_SECRET);
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: KDL_ID }, env.JWT_SECRET);
  const sanToken = jwt.sign({ role: 'SAN', stmdtdl_ma: SAN_ID }, env.JWT_SECRET);
  const calls = [];
  try {
    await withPatches(
      [
        [khService, 'listPublic', async (khMa) => {
          calls.push(['public', khMa]);
          return { san: [], kdl: [] };
        }],
        [khService, 'listWallet', async (khMa, query) => {
          calls.push(['wallet', khMa, { ...query }]);
          return { loai: 'kdl', items: [], meta: { page: 2, pageSize: 5, total: 0, totalPages: 0 }, so_luong: { san: 0, kdl: 0 } };
        }],
        [khService, 'save', async (khMa, loai, token) => {
          calls.push(['save', khMa, loai, token]);
          return { saved: true };
        }],
        [kdlService, 'listVouchers', async (kdlMa) => {
          calls.push(['kdl', kdlMa]);
          return [];
        }],
        [sanService, 'listVouchers', async (sanMa) => {
          calls.push(['san', sanMa]);
          return [];
        }],
      ],
      async () => {
        assert.equal((await fetch(`${base}/public/ma-giam-gia`)).status, 200);
        const khHeaders = { Authorization: `Bearer ${khToken}` };
        assert.equal((await fetch(`${base}/public/ma-giam-gia`, { headers: khHeaders })).status, 200);

        assert.equal((await fetch(`${base}/kh/kho-ma`)).status, 401);
        assert.equal((await fetch(`${base}/kh/kho-ma`, { headers: { Authorization: `Bearer ${kdlToken}` } })).status, 403);
        assert.equal((await fetch(`${base}/kh/kho-ma?loai=kdl&page=2&pageSize=5`, { headers: khHeaders })).status, 200);
        const saveRes = await fetch(`${base}/kh/kho-ma/luu`, {
          method: 'POST',
          headers: { ...khHeaders, 'Content-Type': 'application/json' },
          body: JSON.stringify({ loai: 'kdl', voucher_token: 'tok' }),
        });
        assert.equal(saveRes.status, 200);

        assert.equal((await fetch(`${base}/kdl/ma-giam-gia`)).status, 401);
        assert.equal((await fetch(`${base}/kdl/ma-giam-gia`, { headers: khHeaders })).status, 403);
        assert.equal((await fetch(`${base}/kdl/ma-giam-gia`, { headers: { Authorization: `Bearer ${kdlToken}` } })).status, 200);
        assert.equal((await fetch(`${base}/san/ma-giam-gia`, { headers: { Authorization: `Bearer ${sanToken}` } })).status, 200);
      }
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  assert.deepEqual(calls, [
    ['public', null],
    ['public', KH_ID],
    ['wallet', KH_ID, { loai: 'kdl', page: '2', pageSize: '5' }],
    ['save', KH_ID, 'kdl', 'tok'],
    ['kdl', KDL_ID],
    ['san', SAN_ID],
  ]);
});
