process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../src/config/db');
const { calcMarkupPrice } = require('../src/shared/utils/money');
const detailModel = require('../src/models/common/publicDetailModel');
const detailService = require('../src/services/common/publicDetailService');
const dvExplore = require('../src/models/common/publicExploreModel');
const dtqExplore = require('../src/models/common/publicDtqExploreModel');
const khSocial = require('../src/models/kh/khSocialModel');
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

test('Markup: calcMarkupPrice tính đúng phí sàn & giá khách thấy (làm tròn half-up 1đ)', () => {
  const m1 = calcMarkupPrice('100000.00', '10.00');
  assert.equal(m1.gia_kdl_nhan, '100000.00');
  assert.equal(m1.phi_san, '10000.00');
  assert.equal(m1.gia_khach, '110000.00');

  const m2 = calcMarkupPrice('123000.00', '7.5');
  assert.equal(m2.phi_san, '9225.00');
  assert.equal(m2.gia_khach, '132225.00');

  // 100001 * 7.5% = 7500.075 -> 7500; 100007 * 7.5% = 7500.525 -> 7501
  assert.equal(calcMarkupPrice('100001.00', '7.50').phi_san, '7500.00');
  assert.equal(calcMarkupPrice('100007.00', '7.50').phi_san, '7501.00');

  // Không có phí sàn (null / 0)
  const m0 = calcMarkupPrice('50000', null);
  assert.equal(m0.phi_san, '0.00');
  assert.equal(m0.gia_khach, '50000.00');
});

test('publicDetailService: PUBLIC/KH chỉ thấy giá đã cộng phí sàn, không lộ gia_kdl_nhan', async () => {
  const row = {
    dvkdl_ma: 'DV000001',
    dvkdl_ten: 'Vé cáp treo',
    kdl_ma: 'KDL000001',
    kdl_ten: 'KDL Núi Xanh',
    ttduyet_ma: 'DA_DUYET',
    pcks_phantram: '10.00',
    dvkdl_luotxem: 5,
    bang_gia: [{ dtv_ma: 'DTV01', dtv_ten: 'Người lớn', kgpvkdl_ma: 'KG01', gia: '100000.00' }],
  };
  const slug = encodeEntitySlug(row.dvkdl_ten, row.dvkdl_ma);

  await withPatches(
    [
      [detailModel, 'findDichVu', async () => ({ ...row })],
      [detailModel, 'incrementDichVuView', async () => 1],
    ],
    async () => {
      const pub = await detailService.getDichVu(slug, null);
      assert.equal(pub.bang_gia[0].gia, '110000.00');
      assert.equal('gia_kdl_nhan' in pub.bang_gia[0], false);
      assert.equal('phi_san' in pub.bang_gia[0], false);
      assert.equal('pcks_phantram' in pub, false);

      const owner = await detailService.getDichVu(slug, { role: 'KDL', kdl_ma: 'KDL000001' });
      assert.equal(owner.bang_gia[0].gia, '110000.00');
      assert.equal(owner.bang_gia[0].gia_kdl_nhan, '100000.00');
      assert.equal(owner.bang_gia[0].phi_san, '10000.00');
      assert.equal(owner.pcks_phantram, '10.00');

      const otherKdl = await detailService.getDichVu(slug, { role: 'KDL', kdl_ma: 'KDL000999' });
      assert.equal(otherKdl.bang_gia[0].gia, '110000.00');
      assert.equal('gia_kdl_nhan' in otherKdl.bang_gia[0], false);

      const san = await detailService.getDichVu(slug, { role: 'SAN', stmdtdl_ma: 'SAN01' });
      assert.equal(san.bang_gia[0].gia_kdl_nhan, '100000.00');
      assert.equal(san.bang_gia[0].phi_san, '10000.00');
    }
  );
});

test('SQL Khám phá & Yêu thích cộng phí chiết khấu sàn khi tính gia_thap_nhat', async () => {
  const captured = [];
  await withPatches(
    [[db, 'query', async (sql) => { captured.push(sql); return { rows: [], rowCount: 0 }; }]],
    async () => {
      await dvExplore.listDichVu({ gia_tu: '100000', gia_den: '200000', sort: 'gia_tang' }, 10, 0);
      await dtqExplore.listDiemThamQuan({ sort: 'gia_giam' }, 10, 0);
      await khSocial.listLikedDichVu('KH000001');
      await khSocial.listLikedDiemThamQuan('KH000001');
    }
  );
  for (const sql of captured) {
    assert.match(sql, /phichieckhausan/);
    assert.match(sql, /pcks_phantram/);
    assert.match(sql, /ROUND\(/);
  }
});
