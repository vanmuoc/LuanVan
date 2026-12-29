process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');

const detailModel = require('../src/models/common/publicDetailModel');
const detailService = require('../src/services/common/publicDetailService');
const cancelModel = require('../src/models/kh/khCancelOrderModel');
const timeFeeModel = require('../src/models/kdl/kdlTimeFeeModel');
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

const POLICY = {
  ten: 'Hủy trong vòng 24 giờ',
  mo_ta: 'Ghi chú của KDL',
  phan_tram: '12.50',
  thoi_gian_doi: 24,
  ap_dung_tu: '2026-12-22T00:00:00.000Z',
};

test('publicDetailService: chuẩn hóa chính sách hủy hiện hành của KDL', async () => {
  const row = { kdl_ma: 'KDL000001', kdl_ten: 'KDL A', chinh_sach_huy: { ...POLICY } };
  const slug = encodeEntitySlug(row.kdl_ten, row.kdl_ma);

  await withPatches(
    [[detailModel, 'findKhuDuLich', async () => ({ ...row })]],
    async () => {
      const data = await detailService.getKhuDuLich(slug);
      assert.deepEqual(data.chinh_sach_huy, {
        ten: POLICY.ten,
        mo_ta: POLICY.mo_ta,
        phan_tram: 12.5,
        thoi_gian_doi: 24,
        ap_dung_tu: POLICY.ap_dung_tu,
      });
    }
  );
});

test('publicDetailService: KDL chưa có chính sách trả null', async () => {
  const row = { kdl_ma: 'KDL000002', kdl_ten: 'KDL B' };
  const slug = encodeEntitySlug(row.kdl_ten, row.kdl_ma);

  await withPatches(
    [[detailModel, 'findKhuDuLich', async () => ({ ...row })]],
    async () => {
      const data = await detailService.getKhuDuLich(slug);
      assert.equal(data.chinh_sach_huy, null);
    }
  );
});

test('publicDetailModel: cả 3 query chi tiết đều lấy chính sách hủy đang áp dụng', async () => {
  const captured = [];
  const client = {
    query: async (sql) => {
      captured.push(sql);
      return { rows: [], rowCount: 0 };
    },
  };

  await detailModel.findKhuDuLich('KDL000001', client);
  await detailModel.findDichVu('DV000001', client);
  await detailModel.findDiemThamQuan('DTQ000001', client);

  assert.equal(captured.length, 3);
  for (const sql of captured) {
    assert.match(sql, /phuphihuydonkdl/);
    assert.match(sql, /pphd_kdl_thoigian <= NOW\(\)/);
    assert.match(sql, /pphd_kdl_ma DESC/);
    assert.match(sql, /chinh_sach_huy/);
  }
});

test('khCancelOrderModel: chọn chính sách mới nhất có tie-breaker', async () => {
  const captured = [];
  const client = {
    query: async (sql) => {
      captured.push(sql);
      return { rows: [], rowCount: 0 };
    },
  };

  await cancelModel.listFeePolicies(['KDL000001'], client);

  assert.equal(captured.length, 1);
  assert.match(captured[0], /pphd_kdl_ma DESC/);
});

test('kdlTimeFeeModel: danh sách chính sách cũng dùng cùng tie-breaker', async () => {
  const captured = [];
  const client = {
    query: async (sql) => {
      captured.push(sql);
      return { rows: [], rowCount: 0 };
    },
  };

  await timeFeeModel.listPhiHuy('KDL000001', client);

  assert.equal(captured.length, 1);
  assert.match(captured[0], /ORDER BY pphd_kdl_thoigian DESC, pphd_kdl_ma DESC/);
});
