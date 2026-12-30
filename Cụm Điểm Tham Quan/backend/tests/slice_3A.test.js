process.env.NODE_ENV = 'test';

/**
 * Gói 3A — Khám phá toàn sàn (KDL/DV/DTQ), Trang chủ & Khám phá theo KDL.
 * Mock tầng model để kiểm tra nghiệp vụ; test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');

const app = require('../src/app');
const db = require('../src/config/db');
const kdlModel = require('../src/models/common/publicKdlExploreModel');
const dvModel = require('../src/models/common/publicExploreModel');
const dtqModel = require('../src/models/common/publicDtqExploreModel');
const albumModel = require('../src/models/common/publicAlbumModel');
const service = require('../src/services/common/publicExploreService');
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

const KDL_ROW = { kdl_ma: 'KDL000001', kdl_ten: 'Làng Du lịch Mỹ Khánh', kdl_danhgia: '4.50', kdl_theodoi: 7 };
const DV_ROW = { dvkdl_ma: 'DV000001', dvkdl_ten: 'Vé cáp treo', kdl_ma: 'KDL000001', kdl_ten: 'Làng Du lịch Mỹ Khánh', gia_thap_nhat: '150000.00' };
const DTQ_ROW = { dtq_ma: 'DTQ000001', dtq_ten: 'Đỉnh núi', kdl_ma: 'KDL000001', kdl_ten: 'Làng Du lịch Mỹ Khánh', gia_thap_nhat: '90000.00' };

test('3A.1 Khám phá KDL: trả slug + meta phân trang, chuyển bộ lọc đã trim', async () => {
  let seen = null;
  await withPatches(
    [
      [kdlModel, 'listKdl', async (filters, limit, offset) => {
        seen = { filters, limit, offset };
        return [{ ...KDL_ROW }];
      }],
      [kdlModel, 'countKdl', async () => 21],
    ],
    async () => {
      const res = await service.listKhuDuLich({ q: '  mỹ khánh ', th_ma: ' TH000001 ', page: '2', pageSize: '10' });
      assert.equal(res.items.length, 1);
      assert.ok(res.items[0].kdl_slug);
      assert.deepEqual(res.meta, { page: 2, pageSize: 10, total: 21, totalPages: 3 });
    }
  );
  assert.equal(seen.filters.q, 'mỹ khánh');
  assert.equal(seen.filters.th_ma, 'TH000001');
  assert.equal(seen.limit, 10);
  assert.equal(seen.offset, 10);
});

test('3A.2 Khám phá Dịch vụ: giải mã kdl_slug và mở rộng ngành cha thành các ngành con', async () => {
  let seen = null;
  const slug = encodeEntitySlug('Làng Du lịch Mỹ Khánh', 'KDL000001');
  await withPatches(
    [
      [dtqModel, 'listNganhWithDescendants', async (ma) => [{ ndv_ma: ma }, { ndv_ma: 'NDV000009' }]],
      [dvModel, 'listDichVu', async (filters) => {
        seen = filters;
        return [{ ...DV_ROW }];
      }],
      [dvModel, 'countDichVu', async () => 1],
      [albumModel, 'listAnhDichVuTheoMa', async (ids) => [{ ma: ids[0], link: '/uploads/dv-a.jpg', thutu: 0 }]],
    ],
    async () => {
      const res = await service.listDichVu({ kdl_slug: slug, ndv_ma: 'NDV000001', gia_tu: '100000', gia_den: '200000' });
      assert.ok(res.items[0].dvkdl_slug);
      assert.ok(res.items[0].kdl_slug);
      assert.deepEqual(res.items[0].hinh_anh, [{ link: '/uploads/dv-a.jpg', thutu: 0 }]);
      assert.equal(res.meta.total, 1);
    }
  );
  assert.equal(seen.kdl_ma, 'KDL000001');
  assert.deepEqual(seen.ndv_ids, ['NDV000001', 'NDV000009']);
  assert.equal(seen.gia_tu, '100000');
});

test('3A.3 Ngành không tồn tại: lọc rỗng, không quét toàn sàn', async () => {
  let seen = null;
  await withPatches(
    [
      [dtqModel, 'listNganhWithDescendants', async () => []],
      [dtqModel, 'listDiemThamQuan', async (filters) => {
        seen = filters;
        return [];
      }],
      [dtqModel, 'countDiemThamQuan', async () => 0],
    ],
    async () => {
      await service.listDiemThamQuan({ ndv_ma: 'NDV_KHONG_CO' });
    }
  );
  assert.deepEqual(seen.ndv_ids, ['__NONE__']);
});

test('3A.4 Bộ lọc công khai không hợp lệ: ngày sai, giá âm, giá đảo chiều đều 422', async () => {
  const bad = (query) =>
    assert.rejects(
      () => service.listDichVu(query),
      (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
    );
  await bad({ ngay: '2026-13-40' });
  await bad({ ngay: '31/12/2026' });
  await bad({ gia_tu: '-1' });
  await bad({ gia_tu: '200000', gia_den: '100000' });
});

test('3A.5 Trang chủ trả đủ 4 khối dữ liệu kèm slug, không lộ slug rỗng', async () => {
  await withPatches(
    [
      [kdlModel, 'listKdl', async () => [{ ...KDL_ROW, dc_gps: 'https://maps.app.goo.gl/MyKhanhDemo123' }]],
      [dvModel, 'listDichVu', async () => [{ ...DV_ROW }]],
      [dtqModel, 'listDiemThamQuan', async () => [{ ...DTQ_ROW }]],
      [albumModel, 'listAnhDichVuTheoMa', async () => [{ ma: 'DV000001', link: '/uploads/home-dv.jpg', thutu: 0 }]],
      [albumModel, 'listAnhDiemThamQuanTheoMa', async () => [{ ma: 'DTQ000001', link: '/uploads/home-dtq.jpg', thutu: 0 }]],
    ],
    async () => {
      const home = await service.getHome();
      assert.deepEqual(Object.keys(home).sort(), ['map_pins', 'popular_dich_vu', 'popular_dtq', 'top_kdl']);
      assert.ok(home.top_kdl[0].kdl_slug);
      assert.equal(home.top_kdl[0].dc_gps, 'https://maps.app.goo.gl/MyKhanhDemo123');
      assert.ok(home.popular_dich_vu[0].dvkdl_slug);
      assert.ok(home.popular_dtq[0].dtq_slug);
      assert.equal(home.popular_dich_vu[0].hinh_anh.length, 1);
      assert.equal(home.popular_dtq[0].hinh_anh[0].link, '/uploads/home-dtq.jpg');
      assert.deepEqual(home.map_pins, []);
    }
  );
});

test('3A.6 Khám phá theo KDL: giải mã slug, trả danh mục + sản phẩm; slug sai 404', async () => {
  const slug = encodeEntitySlug(KDL_ROW.kdl_ten, KDL_ROW.kdl_ma);
  await withPatches(
    [
      [kdlModel, 'findKdl', async () => ({ ...KDL_ROW })],
      [kdlModel, 'listKhudichvu', async () => [{ kdv_ma: 'KDV000001', kdv_ten: 'Khu ẩm thực' }]],
      [kdlModel, 'listDanhMucDv', async () => [{ dmdvkdl_ma: 'DMDV000001', dmdvkdl_ten: 'Danh mục DV' }]],
      [kdlModel, 'listDanhMucDtq', async () => [{ dmdtq_ma: 'DMDTQ000001', dmdtq_ten: 'Danh mục DTQ' }]],
      [kdlModel, 'listKhungGio', async () => [{ kgpvkdl_ma: 'KG000001', kgpvkdl_ten: 'Ca sáng' }]],
      [albumModel, 'listAnhDichVuTheoMa', async () => [
        { ma: 'DV000001', link: '/uploads/dv-1.jpg', thutu: 0 },
        { ma: 'DV000001', link: '/uploads/dv-2.jpg', thutu: 1 },
      ]],
      [albumModel, 'listAnhDiemThamQuanTheoMa', async () => [
        { ma: 'DTQ000001', link: '/uploads/dtq-1.jpg', thutu: 0 },
      ]],
      [dvModel, 'listDichVu', async () => [{ ...DV_ROW }]],
      [dtqModel, 'listDiemThamQuan', async () => [{ ...DTQ_ROW }]],
    ],
    async () => {
      const res = await service.getKdlSanPham(slug, { q: ' vé ' });
      assert.equal(decodeEntitySlug(res.khu_du_lich.kdl_slug), KDL_ROW.kdl_ma);
      assert.equal(res.khudichvu.length, 1);
      assert.equal(res.danh_muc_dich_vu.length, 1);
      assert.equal(res.danh_muc_diem_tham_quan.length, 1);
      assert.equal(res.khung_gio.length, 1);
      assert.ok(res.dich_vu[0].dvkdl_slug);
      assert.ok(res.diem_tham_quan[0].dtq_slug);
      assert.deepEqual(res.dich_vu[0].hinh_anh, [
        { link: '/uploads/dv-1.jpg', thutu: 0 },
        { link: '/uploads/dv-2.jpg', thutu: 1 },
      ]);
      assert.deepEqual(res.diem_tham_quan[0].hinh_anh, [
        { link: '/uploads/dtq-1.jpg', thutu: 0 },
      ]);
    }
  );

  await withPatches([[kdlModel, 'findKdl', async () => null]], async () => {
    await assert.rejects(() => service.getKdlSanPham(slug, {}), (err) => err.status === 404);
  });
  await assert.rejects(() => service.getKdlSanPham('slug~hong', {}), (err) => err.status === 404);
});

test('3A.7 SQL danh sách chỉ lấy trạng thái duyệt mới nhất DA_DUYET', async () => {
  const captured = [];
  await withPatches(
    [
      [db, 'query', async (sql) => {
        captured.push(sql);
        return { rows: [], rowCount: 0 };
      }],
    ],
    async () => {
      await dvModel.listDichVu({ sort: 'gia_tang' }, 5, 0);
      await dtqModel.listDiemThamQuan({ ngay: '2026-12-25' }, 5, 0);
      await dvModel.countDichVu({ kgpvkdl_ma: '08:00-12:00' });
      await dtqModel.countDiemThamQuan({ kgpvkdl_ma: 'KG000001' });
    }
  );
  const dvSql = captured[0];
  const dtqSql = captured[1];
  assert.match(dvSql, /chitiet_tt_duyet_dvkdl/);
  assert.match(dvSql, /'DA_DUYET'/);
  assert.match(dvSql, /ORDER BY price\.gia_thap_nhat ASC/);
  assert.match(dtqSql, /chitiet_ttd_dtq/);
  assert.match(dtqSql, /'DA_DUYET'/);
  assert.match(dtqSql, /dtqton_soluongton > 0/);
  assert.match(captured[2], /COUNT\(\*\)/);
  assert.match(captured[2], /to_char\(k\.kgpvkdl_batdau, 'HH24:MI'\)/);
  assert.match(captured[3], /khunggiophucvu/);
});

test('3A.8 HTTP: các route khám phá công khai trả đúng shape, route san-pham không bị nuốt', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const calls = [];
  try {
    await withPatches(
      [
        [service, 'getHome', async () => ({ top_kdl: [], popular_dich_vu: [], popular_dtq: [], map_pins: [] })],
        [service, 'listKhuDuLich', async () => ({ items: [{ kdl_slug: 'a' }], meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 } })],
        [service, 'listDichVu', async () => ({ items: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } })],
        [service, 'listDiemThamQuan', async () => ({ items: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } })],
        [service, 'getKdlSanPham', async (slug, query) => {
          calls.push([slug, query.q]);
          return { khu_du_lich: { kdl_slug: slug }, dich_vu: [], diem_tham_quan: [] };
        }],
      ],
      async () => {
        const home = await fetch(`${base}/public/kham-pha/trang-chu`);
        assert.equal(home.status, 200);
        assert.ok((await home.json()).data.top_kdl);

        const kdl = await fetch(`${base}/public/kham-pha/khu-du-lich?page=1&pageSize=20`);
        const kdlBody = await kdl.json();
        assert.equal(kdl.status, 200);
        assert.ok(Array.isArray(kdlBody.data));
        assert.equal(kdlBody.meta.total, 1);

        assert.equal((await fetch(`${base}/public/kham-pha/dich-vu`)).status, 200);
        assert.equal((await fetch(`${base}/public/kham-pha/diem-tham-quan`)).status, 200);

        const sanPham = await fetch(`${base}/public/kham-pha/khu-du-lich/slug-that/san-pham?q=cap`);
        assert.equal(sanPham.status, 200);
        assert.equal((await sanPham.json()).data.khu_du_lich.kdl_slug, 'slug-that');      }
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  assert.deepEqual(calls, [['slug-that', 'cap']]);
});

test('3A.9 Khám phá theo KDL: chuyển đúng ngành, loại DV/DTQ riêng và khoảng giá', async () => {
  const slug = encodeEntitySlug(KDL_ROW.kdl_ten, KDL_ROW.kdl_ma);
  let dvFilters = null;
  let dtqFilters = null;
  await withPatches(
    [
      [kdlModel, 'findKdl', async () => ({ ...KDL_ROW })],
      [kdlModel, 'listKhudichvu', async () => []],
      [kdlModel, 'listDanhMucDv', async () => []],
      [kdlModel, 'listDanhMucDtq', async () => []],
      [kdlModel, 'listKhungGio', async () => []],
      [dtqModel, 'listNganhWithDescendants', async (ma) => [{ ndv_ma: ma }]],
      [dvModel, 'listDichVu', async (f) => { dvFilters = f; return []; }],
      [dtqModel, 'listDiemThamQuan', async (f) => { dtqFilters = f; return []; }],
    ],
    async () => {
      await service.getKdlSanPham(slug, {
        ndv_ma: 'NDV000001',
        ldvkql_ma: 'LDV000001',
        ldtq_ma: 'LDTQ000001',
        gia_tu: '50000',
        gia_den: '300000',
      });
    }
  );
  assert.equal(dvFilters.kdl_ma, KDL_ROW.kdl_ma);
  assert.equal(dvFilters.loai_ma, 'LDV000001');
  assert.deepEqual(dvFilters.ndv_ids, ['NDV000001']);
  assert.equal(dvFilters.gia_tu, '50000');
  assert.equal(dvFilters.gia_den, '300000');
  assert.equal(dtqFilters.loai_ma, 'LDTQ000001');
  assert.deepEqual(dtqFilters.ndv_ids, ['NDV000001']);
});
