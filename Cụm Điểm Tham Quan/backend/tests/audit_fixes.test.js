process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const db = require('../src/config/db');
const kdlVoucherModel = require('../src/models/kdl/kdlVoucherModel');
const sanVoucherModel = require('../src/models/san/sanVoucherModel');
const kdlVoucherService = require('../src/services/kdl/kdlVoucherService');
const sanVoucherService = require('../src/services/san/sanVoucherService');
const khVoucherModel = require('../src/models/kh/khVoucherWalletModel');
const khVoucherService = require('../src/services/kh/khVoucherWalletService');
const dvPriceStock = require('../src/models/kdl/dichVuPriceStockModel');
const dvModel = require('../src/models/kdl/dichVuKdlModel');
const dvService = require('../src/services/kdl/dichVuKdlService');
const timeFeeModel = require('../src/models/kdl/kdlTimeFeeModel');
const timeFeeService = require('../src/services/kdl/kdlTimeFeeService');
const sanModModel = require('../src/models/san/sanModerationModel');
const sanModService = require('../src/services/san/sanModerationService');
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

function fakeClient(captured = []) {
  return {
    query: async (sql) => {
      captured.push(sql);
      return { rows: [], rowCount: 0 };
    },
    release: () => {},
  };
}

test('FIX.1 Tắt mã giảm giá KDL & Sàn: gửi thông báo VÀ gọi deleteSavers xóa khỏi kho lưu', async () => {
  let kdlDeleted = null;
  let sanDeleted = null;
  await withPatches(
    [
      [kdlVoucherModel, 'findOwned', async () => ({ mgg_kdl_ma: 'MGGKDL000001', mgg_kdl_trangthai: true })],
      [kdlVoucherModel, 'update', async (ma, kdlMa, data) => ({ ...data, mgg_kdl_ma: ma, kdl_ma: kdlMa, mgg_kdl_trangthai: false })],
      [kdlVoucherModel, 'saverKh', async () => [{ kh_ma: 'KH000001' }]],
      [kdlVoucherModel, 'deleteSavers', async (ma) => { kdlDeleted = ma; return []; }],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      await kdlVoucherService.updateVoucher('KDL000001', 'MGGKDL000001', {
        mgg_kdl_ten: 'A', mgg_kdl_thoigianbatdau: '2026-12-26T08:00:00+07:00',
        mgg_kdl_thoigianketthuc: '2026-12-28T08:00:00+07:00', mgg_kdl_phantram: '10.00',
        mgg_kdl_soluongconlai: 5, mgg_kdl_trangthai: false,
      });
    }
  );
  assert.equal(kdlDeleted, 'MGGKDL000001');

  await withPatches(
    [
      [sanVoucherModel, 'findOwned', async () => ({ mgg_san_ma: 'MGGSAN000001', mgg_san_trangthai: true })],
      [sanVoucherModel, 'update', async (ma, sanMa, data) => ({ ...data, mgg_san_ma: ma, stmdtdl_ma: sanMa, mgg_san_trangthai: false })],
      [sanVoucherModel, 'saverKh', async () => [{ kh_ma: 'KH000002' }]],
      [sanVoucherModel, 'deleteSavers', async (ma) => { sanDeleted = ma; return []; }],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      await sanVoucherService.updateVoucher('SAN000001', 'MGGSAN000001', {
        mgg_san_ten: 'B', mgg_san_mota: 'M', mgg_san_thoidiembatdau: '2026-12-26T08:00:00+07:00',
        mgg_san_thoidiemketthuc: '2026-12-28T08:00:00+07:00', mgg_san_phantramgiam: '10.00',
        mgg_san_soluongconlai: 5, mgg_san_trangthai: false,
      });
    }
  );
  assert.equal(sanDeleted, 'MGGSAN000001');
});

test('FIX.2 Tồn vé ngày: bảo toàn snapshot sovetoida cũ, chặn 422 nếu tồn mới vượt snapshot cũ', async () => {
  await withPatches(
    [
      [dvModel, 'findDichVu', async () => ({ dvkdl_ma: 'DV000001', dvkdl_sovetoidatrongngay: 100 })],
      [dvPriceStock, 'existsKhungGioOfProduct', async () => true],
      [dvPriceStock, 'upsertTonRange', async () => ({ exceededSnapshotMax: 30 })],
    ],
    async () => {
      await assert.rejects(
        () => dvService.addTon('KDL000001', 'DV000001', {
          dtv_ma: 'DTV000001', kgpvkdl_ma: 'KGPV000001', tu_ngay: '2026-12-26', den_ngay: '2026-12-27', soluongton: 45,
        }),
        (err) => err.status === 422 && /30 vé\/ngày/.test(err.message)
      );
    }
  );
});

test('FIX.3 Xóa khung giờ: chưa phát sinh lịch trình → xóa cứng; đã phát sinh lịch trình → chuyển ngừng phục vụ', async () => {
  let deleted = false;
  let deactivated = false;
  await withPatches(
    [
      [timeFeeModel, 'findKhungGio', async () => ({ kgpvkdl_ma: 'KGPV000009', kgpvkdl_trangthai: true, dvkdl_ma: 'DV000001' })],
      [timeFeeModel, 'countOtherActiveShifts', async () => 1],
      [timeFeeModel, 'countItineraryUsage', async () => ({ so_dv: 0, so_dtq: 0 })],
      [timeFeeModel, 'deleteKhungGio', async () => { deleted = true; return 1; }],
    ],
    async () => {
      const res = await timeFeeService.deleteKhungGio('KDL000001', 'KGPV000009');
      assert.equal(res.deactivated, false);
    }
  );
  assert.equal(deleted, true);

  await withPatches(
    [
      [timeFeeModel, 'findKhungGio', async () => ({ kgpvkdl_ma: 'KGPV000010', kgpvkdl_trangthai: true, dvkdl_ma: 'DV000001' })],
      [timeFeeModel, 'countOtherActiveShifts', async () => 1],
      [timeFeeModel, 'countItineraryUsage', async () => ({ so_dv: 1, so_dtq: 0 })],
      [timeFeeModel, 'deactivateKhungGio', async () => { deactivated = true; return { kgpvkdl_trangthai: false }; }],
    ],
    async () => {
      const res = await timeFeeService.deleteKhungGio('KDL000001', 'KGPV000010');
      assert.equal(res.deactivated, true);
    }
  );
  assert.equal(deactivated, true);
});

test('FIX.4 Kiểm duyệt Sàn: chặn chuyển trạng thái sai quy trình (409 CONFLICT)', async () => {
  await withPatches(
    [[sanModModel, 'findDichVu', async () => ({ dvkdl_ma: 'DV000001', dvkdl_ten: 'DV', kdl_ma: 'KDL000001', ttduyet_ma: 'CHUA_GUI_DUYET' })]],
    async () => {
      await assert.rejects(
        () => sanModService.moderate('dich-vu', 'DV000001', { ttduyet_ma: 'DA_DUYET', noidung: '' }),
        (err) => err.status === 409 && err.code === 'CONFLICT'
      );
    }
  );
  await withPatches(
    [[sanModModel, 'findDichVu', async () => ({ dvkdl_ma: 'DV000001', dvkdl_ten: 'DV', kdl_ma: 'KDL000001', ttduyet_ma: 'CHUA_DUYET' })]],
    async () => {
      await assert.rejects(
        () => sanModService.moderate('dich-vu', 'DV000001', { ttduyet_ma: 'DINH_CHI', noidung: 'Đình chỉ sớm' }),
        (err) => err.status === 409 && err.code === 'CONFLICT'
      );
    }
  );
});

test('FIX.5 Lọc voucher công khai theo kdl_slug: chỉ trả đúng voucher của KDL đó, ẩn mã gốc', async () => {
  const kdlSlug = encodeEntitySlug('KDL Mỹ Khánh', 'KDL000001');
  await withPatches(
    [
      [khVoucherModel, 'listActiveKdl', async () => [
        { ma: 'MGGKDL000001', ten: 'Ưu đãi KDL 1', mota: '', hinhanh: null, phantram: '10.00', so_tien_giam_toi_da: null, soluongconlai: 5, batdau: '2026-12-26T00:00:00Z', ketthuc: '2026-12-30T00:00:00Z', kdl_ma: 'KDL000001', kdl_ten: 'KDL Mỹ Khánh' },
        { ma: 'MGGKDL000002', ten: 'Ưu đãi KDL 2', mota: '', hinhanh: null, phantram: '20.00', so_tien_giam_toi_da: null, soluongconlai: 5, batdau: '2026-12-26T00:00:00Z', ketthuc: '2026-12-30T00:00:00Z', kdl_ma: 'KDL000002', kdl_ten: 'KDL Khác' },
      ]],
    ],
    async () => {
      const res = await khVoucherService.listPublic(null, kdlSlug);
      assert.equal(res.san.length, 0);
      assert.equal(res.kdl.length, 1);
      assert.equal(res.kdl[0].ten, 'Ưu đãi KDL 1');
      assert.ok(!('kdl_ma' in res.kdl[0]));
    }
  );
});
