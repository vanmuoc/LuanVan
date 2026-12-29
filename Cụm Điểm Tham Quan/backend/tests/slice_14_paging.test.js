process.env.NODE_ENV = 'test';

/**
 * Kiểm thử phân trang phía Server cho toàn bộ API Nhóm 3A & Lịch sử nhận trợ giá PTTG KDL.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const khVoucherModel = require('../src/models/kh/khVoucherWalletModel');
const khVoucherService = require('../src/services/kh/khVoucherWalletService');
const kdlModel = require('../src/models/common/publicKdlExploreModel');
const pubDvModel = require('../src/models/common/publicExploreModel');
const pubDtqModel = require('../src/models/common/publicDtqExploreModel');
const albumService = require('../src/services/common/publicAlbumService');
const pubExploreService = require('../src/services/common/publicExploreService');
const khTicketModel = require('../src/models/kh/khTicketReadModel');
const khTicketService = require('../src/services/kh/khTicketPassService');
const dvModel = require('../src/models/kdl/dichVuKdlModel');
const dvService = require('../src/services/kdl/dichVuKdlService');
const dtqModel = require('../src/models/kdl/diemThamQuanModel');
const dtqService = require('../src/services/kdl/diemThamQuanService');
const kdlVoucherModel = require('../src/models/kdl/kdlVoucherModel');
const kdlVoucherService = require('../src/services/kdl/kdlVoucherService');
const sanVoucherModel = require('../src/models/san/sanVoucherModel');
const sanVoucherService = require('../src/services/san/sanVoucherService');
const sanModModel = require('../src/models/san/sanModerationModel');
const sanModService = require('../src/services/san/sanModerationService');
const settlementModel = require('../src/models/common/settlementModel');
const ticketModel = require('../src/models/common/settlementTicketModel');
const settlementService = require('../src/services/common/settlementService');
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

test('14.1 Săn voucher công khai phân trang theo loại (san/kdl), trả kèm meta & so_luong, không lộ *_ma', async () => {
  await withPatches([
    [khVoucherModel, 'listActiveSan', async (limit, offset) => {
      assert.equal(limit, 12);
      assert.equal(offset, 12);
      return [{ ma: 'MGGSAN000002', ten: 'Ưu đãi Sàn', mota: 'M', hinhanh: null, phantram: 15, soluongconlai: 10, batdau: '2026-12-01', ketthuc: '2026-12-31' }];
    }],
    [khVoucherModel, 'countActiveSan', async () => 18],
    [khVoucherModel, 'countActiveKdl', async () => 7],
    [khVoucherModel, 'savedSanIds', async () => ['MGGSAN000002']],
  ], async () => {
    const res = await khVoucherService.listPublicPage('KH000001', { loai: 'san', page: '2', pageSize: '12' });
    assert.equal(res.loai, 'san');
    assert.equal(res.items.length, 1);
    assert.equal(res.items[0].da_luu, true);
    assert.ok(!('ma' in res.items[0]));
    assert.equal(decodeEntitySlug(res.items[0].voucher_token), 'MGGSAN000002');
    assert.deepEqual(res.meta, { page: 2, pageSize: 12, total: 18, totalPages: 2 });
    assert.deepEqual(res.so_luong, { san: 18, kdl: 7 });
  });
});

test('14.2 Hub KDL getKdlSanPham phân trang khi truyền page/pageSize/loai và trả so_luong tổng', async () => {
  const slug = encodeEntitySlug('KDL Mỹ Khánh', 'KDL000001');
  await withPatches([
    [kdlModel, 'findKdl', async () => ({ kdl_ma: 'KDL000001', kdl_ten: 'KDL Mỹ Khánh' })],
    [kdlModel, 'listKhudichvu', async () => []],
    [kdlModel, 'listDanhMucDv', async () => []],
    [kdlModel, 'listDanhMucDtq', async () => []],
    [kdlModel, 'listKhungGio', async () => []],
    [pubDvModel, 'listDichVu', async (_f, limit, offset) => {
      assert.equal(limit, 12);
      assert.equal(offset, 0);
      return [{ dvkdl_ma: 'DV000001', dvkdl_ten: 'Chèo thuyền', kdl_ma: 'KDL000001', kdl_ten: 'KDL Mỹ Khánh' }];
    }],
    [pubDvModel, 'countDichVu', async () => 15],
    [pubDtqModel, 'countDiemThamQuan', async () => 4],
    [albumService, 'attachDichVu', async (items) => items],
    [albumService, 'attachDiemThamQuan', async (items) => items],
  ], async () => {
    const res = await pubExploreService.getKdlSanPham(slug, { loai: 'dich-vu', page: '1', pageSize: '12' });
    assert.equal(res.dich_vu.length, 1);
    assert.equal(res.diem_tham_quan.length, 0);
    assert.deepEqual(res.so_luong, { dich_vu: 15, diem_tham_quan: 4 });
    assert.deepEqual(res.meta, { page: 1, pageSize: 12, total: 15, totalPages: 2 });
  });
});

test('14.3 Vé của tôi phân trang theo nhóm thời gian (hom_nay / sap_di / da_dung) và giữ đếm 3 tab', async () => {
  await withPatches([
    [khTicketModel, 'countTicketsByGroup', async () => [
      { nhom: 'hom_nay', total: 0 },
      { nhom: 'sap_di', total: 2 },
      { nhom: 'da_dung', total: 25 },
    ]],
    [khTicketModel, 'listTicketsByGroupPage', async (_khMa, _today, active, limit, offset) => {
      assert.equal(active, 'da_dung');
      assert.equal(limit, 12);
      assert.equal(offset, 12);
      return [{
        ma_ve: 'VEDV000099', loai: 'dich-vu', ma: 'DV000001', ten: 'Cáp treo',
        kdl_ma: 'KDL000001', kdl_ten: 'KDL A', kdv_ten: 'Khu 1', khung_gio: '08:00 - 11:00',
        kgpvkdl_ten: 'Ca sáng', ngay: '2026-01-01', gio: '08:00', dtv_ten: 'Người lớn',
        checkin: new Date('2026-01-01T01:00:00Z'), lt_ten: 'Chuyến đi', hd_kdl_ma: 'HD000001', trang_thai: 'HOAN_THANH',
      }];
    }],
  ], async () => {
    const res = await khTicketService.listMyTicketsPage('KH000001', { nhom: 'da_dung', page: '2', pageSize: '12' });
    assert.equal(res.nhom_chon, 'da_dung');
    assert.deepEqual(res.nhom, { hom_nay: 0, sap_di: 2, da_dung: 25 });
    assert.deepEqual(res.meta, { page: 2, pageSize: 12, total: 25, totalPages: 3 });
    assert.equal(res.items[0].ma_ve, 'VEDV000099');
    assert.equal(res.items[0].hd_kdl_ma, undefined);
  });
});

test('14.4 KDL DV/DTQ/Voucher, Sàn Voucher/Kiểm duyệt & PTTG KDL đều hỗ trợ page & pageSize', async () => {
  await withPatches([
    [dvModel, 'listDichVuPage', async (_kdl, limit, offset) => { assert.equal(limit, 24); assert.equal(offset, 0); return [{ dvkdl_ma: 'DV000001', dvkdl_ten: 'DV 1' }]; }],
    [dvModel, 'countDichVu', async () => 30],
    [dtqModel, 'listDiemThamQuanPage', async () => [{ dtq_ma: 'DTQ000001', dtq_ten: 'DTQ 1' }]],
    [dtqModel, 'countDiemThamQuan', async () => 5],
    [kdlVoucherModel, 'listByKdl', async (_kdl, limit, offset) => { assert.equal(limit, 12); assert.equal(offset, 0); return [{ mgg_kdl_ma: 'M1' }]; }],
    [kdlVoucherModel, 'countByKdl', async () => 1],
    [sanVoucherModel, 'listBySan', async (_san, limit, offset) => { assert.equal(limit, 12); assert.equal(offset, 0); return [{ mgg_san_ma: 'S1' }]; }],
    [sanVoucherModel, 'countBySan', async () => 1],
    [sanModModel, 'listDichVuPage', async (st, limit, offset) => {
      assert.equal(st, 'CHUA_DUYET'); assert.equal(limit, 12); assert.equal(offset, 0);
      return [{ dvkdl_ma: 'DV000001', dvkdl_ten: 'DV 1', kdl_ma: 'KDL000001', kdl_ten: 'KDL 1', ttduyet_ma: 'CHUA_DUYET' }];
    }],
    [sanModModel, 'countDichVuByStatus', async () => [{ ttduyet_ma: 'CHUA_DUYET', total: 3 }, { ttduyet_ma: 'DA_DUYET', total: 10 }]],
    [settlementModel, 'listEligibleSubsidyRows', async () => []],
    [ticketModel, 'listSubsidyForKdlPage', async (_kdl, p, limit, offset) => {
      assert.equal(p.trangthai, 'da'); assert.equal(limit, 12); assert.equal(offset, 0);
      return [{ pttg_ma: 'PTTG000001', pttg_tongtien: '50000.00', pttg_trangthai: true, kdl_ma: 'KDL000001', kdl_ten: 'KDL 1', nhg_ten: 'ACB', nhg_bin: '970416', ttnt_kdl_sotaikhoan: '123', ten_chu_tk: 'KDL', so_don: 1 }];
    }],
    [ticketModel, 'countSubsidyForKdl', async () => 14],
  ], async () => {
    const dv = await dvService.listDichVu('KDL000001', { page: '1', pageSize: '24' });
    assert.deepEqual(dv.meta, { page: 1, pageSize: 24, total: 30, totalPages: 2 });
    assert.ok(dv.items[0].dvkdl_slug);

    const dtq = await dtqService.listDiemThamQuan('KDL000001', { page: '1', pageSize: '12' });
    assert.equal(dtq.meta.total, 5);

    const kv = await kdlVoucherService.listVouchersPage('KDL000001', { page: '1', pageSize: '12' });
    assert.equal(kv.meta.total, 1);

    const sv = await sanVoucherService.listVouchersPage('SAN000001', { page: '1', pageSize: '12' });
    assert.equal(sv.meta.total, 1);

    const mod = await sanModService.listPage('dich-vu', { trang_thai: 'CHUA_DUYET', page: '1', pageSize: '12' });
    assert.deepEqual(mod.counts, { ALL: 13, CHUA_DUYET: 3, DA_DUYET: 10 });
    assert.deepEqual(mod.meta, { page: 1, pageSize: 12, total: 3, totalPages: 1 });

    const pttg = await settlementService.getKdlSettlement('KDL000001', { loai: 'tro-gia', trangthai: 'da', page: '1', pageSize: '12' });
    assert.equal(pttg.items.length, 1);
    assert.deepEqual(pttg.meta, { page: 1, pageSize: 12, total: 14, totalPages: 2 });
  });
});

test('14.5 HTTP: các route Nhóm 3A chuyển đúng nhánh phân trang khi có query page/pageSize', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000001' }, env.JWT_SECRET);
  const sanToken = jwt.sign({ role: 'SAN', stmdtdl_ma: 'SAN000001' }, env.JWT_SECRET);
  const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);

  try {
    await withPatches([
      [khVoucherService, 'listPublicPage', async () => ({ loai: 'san', items: [], meta: { page: 1, pageSize: 12, total: 0, totalPages: 0 }, so_luong: { san: 0, kdl: 0 } })],
      [khTicketService, 'listMyTicketsPage', async () => ({ nhom_chon: 'hom_nay', items: [], nhom: { hom_nay: 0, sap_di: 0, da_dung: 0 }, meta: { page: 1, pageSize: 12, total: 0, totalPages: 0 } })],
      [dvService, 'listDichVu', async (_kdl, q) => ({ items: [], meta: { page: Number(q.page), pageSize: Number(q.pageSize), total: 0, totalPages: 0 } })],
      [sanModService, 'listPage', async () => ({ items: [], counts: { ALL: 0 }, meta: { page: 1, pageSize: 12, total: 0, totalPages: 0 } })],
    ], async () => {
      const r1 = await fetch(`${base}/public/ma-giam-gia?loai=san&page=1&pageSize=12`);
      assert.equal(r1.status, 200);
      assert.equal((await r1.json()).data.meta.pageSize, 12);

      const r2 = await fetch(`${base}/kh/ve-cua-toi?nhom=hom_nay&page=1&pageSize=12`, { headers: { Authorization: `Bearer ${khToken}` } });
      assert.equal(r2.status, 200);
      assert.equal((await r2.json()).data.nhom_chon, 'hom_nay');

      const r3 = await fetch(`${base}/kdl/dich-vu?page=1&pageSize=24`, { headers: { Authorization: `Bearer ${kdlToken}` } });
      assert.equal(r3.status, 200);
      assert.equal((await r3.json()).data.meta.pageSize, 24);

      const r4 = await fetch(`${base}/san/kiem-duyet/dich-vu?trang_thai=CHUA_DUYET&page=1&pageSize=12`, { headers: { Authorization: `Bearer ${sanToken}` } });
      assert.equal(r4.status, 200);
      assert.deepEqual((await r4.json()).data.counts, { ALL: 0 });
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
