process.env.NODE_ENV = 'test';

/**
 * Gói 3B — Yêu thích DV/DTQ & Theo dõi KDL (KH-06/KH-07).
 * Mock tầng model để kiểm tra nghiệp vụ; test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');
const model = require('../src/models/kh/khSocialModel');
const service = require('../src/services/kh/khSocialService');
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

const KH = 'KH000001';
const DV_ROW = {
  dvkdl_ma: 'DV000001', dvkdl_ten: 'Vé cáp treo', kdl_ma: 'KDL000001',
  kdl_ten: 'Làng Du lịch Mỹ Khánh', ttduyet_ma: 'DA_DUYET', count: 0, active: false,
};
const DTQ_ROW = {
  dtq_ma: 'DTQ000001', dtq_ten: 'Đỉnh núi', kdl_ma: 'KDL000001',
  kdl_ten: 'Làng Du lịch Mỹ Khánh', ttduyet_ma: 'DA_DUYET', count: 5, active: true,
};
const KDL_ROW = { kdl_ma: 'KDL000001', kdl_ten: 'Làng Du lịch Mỹ Khánh', count: 3, active: false };

function fakeClient(captured) {
  return {
    query: async (sql) => {
      if (captured) captured.push(sql);
      return { rows: [], rowCount: 0 };
    },
    release: () => {},
  };
}

const dvSlug = () => encodeEntitySlug(DV_ROW.dvkdl_ten, DV_ROW.dvkdl_ma);
const dtqSlug = () => encodeEntitySlug(DTQ_ROW.dtq_ten, DTQ_ROW.dtq_ma);
const kdlSlug = () => encodeEntitySlug(KDL_ROW.kdl_ten, KDL_ROW.kdl_ma);

test('3B.1 Thích dịch vụ: giải mã slug, INSERT + đếm lại bộ đếm trong transaction', async () => {
  const seen = {};
  await withPatches(
    [
      [model, 'findDichVu', async (ma, kh) => {
        seen.find = { ma, kh };
        return { ...DV_ROW };
      }],
      [model, 'toggleDichVu', async (ma, kh, active, client) => {
        seen.toggle = { ma, kh, active, hasClient: Boolean(client) };
      }],
      [model, 'syncDichVu', async (ma) => {
        seen.sync = ma;
        return { count: 4 };
      }],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      const res = await service.setInteraction('dich-vu', dvSlug(), KH, true);
      assert.deepEqual(res, { active: true, count: 4 });
    }
  );
  assert.deepEqual(seen.find, { ma: DV_ROW.dvkdl_ma, kh: KH });
  assert.deepEqual(seen.toggle, { ma: DV_ROW.dvkdl_ma, kh: KH, active: true, hasClient: true });
  assert.equal(seen.sync, DV_ROW.dvkdl_ma);
});

test('3B.2 Bỏ thích điểm tham quan: xóa dòng và trả bộ đếm mới', async () => {
  let toggled = null;
  await withPatches(
    [
      [model, 'findDiemThamQuan', async () => ({ ...DTQ_ROW })],
      [model, 'toggleDiemThamQuan', async (ma, kh, active) => {
        toggled = { ma, kh, active };
      }],
      [model, 'syncDiemThamQuan', async () => ({ count: 4 })],
      [db, 'connect', async () => fakeClient()],
    ],
    async () => {
      const res = await service.setInteraction('diem-tham-quan', dtqSlug(), KH, false);
      assert.deepEqual(res, { active: false, count: 4 });
    }
  );
  assert.deepEqual(toggled, { ma: DTQ_ROW.dtq_ma, kh: KH, active: false });
});

test('3B.3 Chỉ cho tương tác với DV/DTQ đang DA_DUYET; slug sai hoặc loại sai bị chặn', async () => {
  let toggled = false;
  const guard = [
    [model, 'findDichVu', async () => ({ ...DV_ROW, ttduyet_ma: 'DINH_CHI' })],
    [model, 'toggleDichVu', async () => {
      toggled = true;
    }],
    [db, 'connect', async () => fakeClient()],
  ];
  await withPatches(guard, async () => {
    await assert.rejects(
      () => service.setInteraction('dich-vu', dvSlug(), KH, true),
      (err) => err.status === 404 && err.code === 'NOT_FOUND'
    );
  });
  assert.equal(toggled, false);

  await assert.rejects(
    () => service.setInteraction('dich-vu', 'slug~hong', KH, true),
    (err) => err.status === 404
  );
  await assert.rejects(
    () => service.setInteraction('nha-hang', dvSlug(), KH, true),
    (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
  );
});

test('3B.4 Trạng thái: nhận type kdl, trả active + count; KDL không tồn tại 404', async () => {
  await withPatches(
    [
      [model, 'findKhuDuLich', async (ma, kh) => ({ ...KDL_ROW, ma, kh, active: true, count: 9 })],
    ],
    async () => {
      const res = await service.getStatus('kdl', kdlSlug(), KH);
      assert.deepEqual(res, { active: true, count: 9 });
    }
  );

  await withPatches([[model, 'findKhuDuLich', async () => null]], async () => {
    await assert.rejects(() => service.getStatus('khu-du-lich', kdlSlug(), KH), (err) => err.status === 404);
  });
});

test('3B.5 Danh sách tương tác: mỗi lượt tải 1 nhóm theo `loai`, slug giải mã đúng mã gốc + số lượng 3 nhóm', async () => {
  const calls = [];
  await withPatches(
    [
      [model, 'listLikedDichVu', async (khMa, limit, offset) => {
        calls.push(['dich-vu', khMa, limit, offset]);
        return [{ ...DV_ROW }];
      }],
      [model, 'listLikedDiemThamQuan', async () => [{ ...DTQ_ROW }]],
      [model, 'listFollowedKhuDuLich', async () => [{ ...KDL_ROW }]],
      [model, 'countLikedDichVu', async () => 3],
      [model, 'countLikedDiemThamQuan', async () => 2],
      [model, 'countFollowedKhuDuLich', async () => 1],
    ],
    async () => {
      const res = await service.getInteractions(KH, { page: '2', pageSize: '5' });
      assert.deepEqual(calls[0], ['dich-vu', KH, 5, 5]);
      assert.equal(res.loai, 'dich-vu');
      assert.equal(decodeEntitySlug(res.items[0].dvkdl_slug), DV_ROW.dvkdl_ma);
      assert.deepEqual(res.meta, { page: 2, pageSize: 5, total: 3, totalPages: 1 });
      assert.deepEqual(res.so_luong, { dich_vu: 3, diem_tham_quan: 2, khu_du_lich: 1 });

      const dtq = await service.getInteractions(KH, { loai: 'diem-tham-quan' });
      assert.equal(dtq.loai, 'diem-tham-quan');
      assert.equal(decodeEntitySlug(dtq.items[0].dtq_slug), DTQ_ROW.dtq_ma);

      const kdl = await service.getInteractions(KH, { loai: 'khu-du-lich' });
      assert.equal(kdl.loai, 'khu-du-lich');
      assert.equal(decodeEntitySlug(kdl.items[0].kdl_slug), KDL_ROW.kdl_ma);
    }
  );
});

test('3B.6 HTTP: bắt buộc đăng nhập KH, route trạng thái không bị nuốt bởi /:type/:slug', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api/kh/tuong-tac`;
  const khToken = jwt.sign({ role: 'KH', kh_ma: KH }, env.JWT_SECRET);
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: 'KDL000001' }, env.JWT_SECRET);
  const calls = [];
  try {
    await withPatches(
      [
        [service, 'getInteractions', async (khMa) => {
          calls.push(['list', khMa]);
          return { dich_vu: [], diem_tham_quan: [], khu_du_lich: [] };
        }],
        [service, 'getStatus', async (type, slug, khMa) => {
          calls.push(['status', type, slug, khMa]);
          return { active: true, count: 1 };
        }],
        [service, 'setInteraction', async (type, slug, khMa, active) => {
          calls.push(['toggle', type, slug, khMa, active]);
          return { active, count: 1 };
        }],
      ],
      async () => {
        assert.equal((await fetch(base)).status, 401);
        assert.equal((await fetch(base, { headers: { Authorization: `Bearer ${kdlToken}` } })).status, 403);

        const headers = { Authorization: `Bearer ${khToken}` };
        const list = await fetch(base, { headers });
        assert.equal(list.status, 200);
        assert.ok((await list.json()).data.khu_du_lich);

        const status = await fetch(`${base}/trang-thai?type=kdl&slug=s1`, { headers });
        assert.equal(status.status, 200);
        assert.deepEqual((await status.json()).data, { active: true, count: 1 });

        const add = await fetch(`${base}/dich-vu/s2`, { method: 'POST', headers });
        assert.equal(add.status, 200);
        const remove = await fetch(`${base}/khu-du-lich/s3`, { method: 'DELETE', headers });
        assert.equal(remove.status, 200);
      }
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  assert.deepEqual(calls, [
    ['list', KH],
    ['status', 'kdl', 's1', KH],
    ['toggle', 'dich-vu', 's2', KH, true],
    ['toggle', 'khu-du-lich', 's3', KH, false],
  ]);
});

test('3B.7 SQL đúng bảng/cột: thoi_diem vs kh_theodoi_kdl_thoidiem, ON CONFLICT và đếm lại', async () => {
  const captured = [];
  const query = async (sql) => {
    captured.push(sql);
    if (sql.includes('diem_tham_quan dtq')) return { rows: [{ ...DTQ_ROW }] };
    if (sql.includes('khudulich kdl')) return { rows: [{ ...KDL_ROW }] };
    return { rows: [{ ...DV_ROW }] };
  };
  await withPatches(
    [
      [db, 'query', query],
      [db, 'connect', async () => fakeClient(captured)],
    ],
    async () => {
      await model.listLikedDichVu(KH);
      await model.listLikedDiemThamQuan(KH);
      await model.listFollowedKhuDuLich(KH);
      await service.setInteraction('dich-vu', dvSlug(), KH, true);
      await service.setInteraction('diem-tham-quan', dtqSlug(), KH, false);
      await service.setInteraction('khu-du-lich', kdlSlug(), KH, true);
    }
  );
  const dvList = captured.find((sql) => sql.includes('FROM thich_dvkdl t'));
  const dtqList = captured.find((sql) => sql.includes('FROM thich_dtq t'));
  const kdlList = captured.find((sql) => sql.includes('FROM kh_theodoi_kdl t'));
  assert.ok(dvList && dtqList && kdlList);
  assert.match(dvList, /s\.ttduyet_ma = 'DA_DUYET'/);
  assert.match(dvList, /t\.thoi_diem DESC/);
  assert.match(dtqList, /s\.ttduyet_ma = 'DA_DUYET'/);
  assert.match(kdlList, /kh_theodoi_kdl_thoidiem/);

  const inserts = captured.filter((sql) => sql.includes('ON CONFLICT DO NOTHING'));
  assert.equal(inserts.length, 2);
  assert.ok(inserts.some((sql) => sql.includes('INSERT INTO thich_dvkdl')));
  assert.ok(inserts.some((sql) => sql.includes('INSERT INTO kh_theodoi_kdl')));
  assert.ok(captured.some((sql) => sql.includes('DELETE FROM thich_dtq')));
  assert.equal(captured.filter((sql) => /COUNT\(\*\)::int/.test(sql)).length, 3);
});
