process.env.NODE_ENV = 'test';

/**
 * Gói 5B — Báo sự cố, hoàn tiền khách hàng (minh chứng + xác nhận/72h) & tra cứu tài khoản ([KH-15], [KDL-14], [SAN-10..11]).
 * Mock tầng model/store (không đụng DB thật), 1 test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');

const incidentModel = require('../src/models/common/incidentModel');
const sanIncidentModel = require('../src/models/common/sanIncidentModel');
const refundModel = require('../src/models/common/refundModel');
const payeeModel = require('../src/models/kh/thongTinNhanTienKhModel');
const lookupModel = require('../src/models/san/sanAccountLookupModel');
const notification = require('../src/shared/services/notificationService');

const incidentService = require('../src/services/common/incidentRefundService');
const sanService = require('../src/services/san/sanIncidentRefundService');
const kdlService = require('../src/services/kdl/kdlRefundService');
const lookupService = require('../src/services/san/sanAccountLookupService');
const dto = require('../src/services/common/incidentRefundDto');
const { encodeEntitySlug, decodeEntitySlug } = require('../src/shared/utils/slugToken');

const HD = 'HD000001';
const KDL = 'KDL000001';
const KH = 'KH000001';
const HOUR = 3600000;

function fakeClient() {
  const counters = {};
  return {
    query: async (sql) => {
      if (/SELECT COALESCE\(MAX\(SUBSTRING/.test(sql)) {
        const table = (String(sql).match(/FROM\s+([a-z_]+)/i) || [])[1] || 'x';
        counters[table] = (counters[table] || 0) + 1;
        return { rows: [{ max_num: String(counters[table] - 1) }], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    },
    release: () => {},
  };
}

async function withPatches(patches, fn) {
  const originals = patches.map(([obj, key]) => [obj, key, obj[key]]);
  for (const [obj, key, value] of patches) obj[key] = value;
  try {
    return await fn();
  } finally {
    for (const [obj, key, value] of originals) obj[key] = value;
  }
}

function refundRow(over = {}) {
  return {
    ht_kdl_ma: 'HTKDL000001',
    ht_kdl_ten: 'Hoàn tiền sự cố - Làng Du lịch Mỹ Khánh',
    ht_kdl_mota: 'Dịch vụ không đúng mô tả',
    ht_kdl_sotienhoan: '120000.00',
    ht_kdl_nguoichuyen: null,
    ht_kdl_hinhanh: null,
    ht_kdl_ghichuchuyen: null,
    ht_kdl_thoidiemlap: new Date('2026-12-20T01:00:00Z'),
    ht_kdl_thoidiemchuyen: null,
    ht_kdl_thoidiemhoantien: null,
    ht_kdl_trangthai: 'CHO_CHUYEN_TIEN',
    ht_kdl_trangthaihoantien: false,
    ht_kdl_lydokhieunai: null,
    ycxlsc_kdl_ma: 'YCSC000001',
    nhg_ma: 'NHG000002', ttnt_kh_sotaikhoan: '9876543210',
    nhg_ten: 'Ngân hàng Á Châu', nhg_logo: '/banks/acb.png', nhg_bin: '970416',
    ttnt_kh_tenchutaikhoan: 'NGUYEN VAN A',
    kdl_ma: KDL, kdl_ten: 'Làng Du lịch Mỹ Khánh',
    hd_kdl_ma: HD, kh_ma: KH, kh_ten: 'Nguyễn Văn A', kh_sdt: '0901234567',
    ...over,
  };
}

function incidentRow(over = {}) {
  return {
    ycxlsc_kdl_ma: 'YCSC000001',
    ycxlsc_kdl_ten: 'Dịch vụ không đúng mô tả',
    ycxlsc_kdl_mota: 'Phòng nghỉ không đúng ảnh',
    ycxlsc_kdl_thoidiemlap: new Date('2026-12-20T01:00:00Z'),
    ycxlsc_kdl_trangthaixuly: false,
    ycxlsc_kdl_thoidiemxuly: null,
    hd_kdl_ma: HD, kdl_ma: KDL, kdl_ten: 'Làng Du lịch Mỹ Khánh', trangthai: 'DA_THANH_TOAN',
    kh_ma: KH, kh_ten: 'Nguyễn Văn A', kh_sdt: '0901234567', lt_ten: 'Chuyến miền Tây',
    minh_chung: [{ hinh_anh: '/uploads/incidents/a.jpg', mota: null, thoidiem: null }],
    da_hoan: '0', hdtkdl_tongtienthanhtoan: '500000.00',
    ...over,
  };
}

const payee = {
  kh_ma: KH, nhg_ma: 'NHG000002', ttnt_kh_sotaikhoan: '9876543210',
  ttnt_kh_tenchutaikhoan: 'NGUYEN VAN A', ttnt_kh_macdinh: true,
  nhg_ten: 'Ngân hàng Á Châu', nhg_logo: '/banks/acb.png', nhg_bin: '970416',
};

function baseMocks(captured, over = {}) {
  return [
    [incidentModel, 'findOwnedSub', async () => ({
      hd_kdl_ma: HD, kdl_ma: KDL, hdtkdl_tongtienthanhtoan: '500000.00',
      kdl_ten: 'Làng Du lịch Mỹ Khánh', kh_ma: KH, kh_ten: 'Nguyễn Văn A',
    })],
    [incidentModel, 'latestSubStatus', async () => over.status || 'DA_THANH_TOAN'],
    [incidentModel, 'hasOpenIncident', async () => Boolean(over.hasOpen)],
    [incidentModel, 'insertIncident', async (data) => captured.incidents.push(data)],
    [incidentModel, 'insertProof', async (data) => captured.proofs.push(data)],
    [incidentModel, 'findDetail', async () => incidentRow({ ...over.incident, ...over.detail })],
    [incidentModel, 'listForKh', async () => [incidentRow()]],
    [incidentModel, 'countForKh', async () => 1],
    [payeeModel, 'findOne', async (khMa, nhgMa, stk) => (
      payee.nhg_ma === nhgMa && payee.ttnt_kh_sotaikhoan === stk ? payee : null
    )],
    [payeeModel, 'listByKhMa', async () => [payee]],
    [refundModel, 'find', async (ma) => refundRow({ ht_kdl_ma: ma, ...over.refund })],
    [refundModel, 'confirm', async (ma) => captured.confirm.push(ma)],
    [refundModel, 'dispute', async (ma, lyDo) => captured.dispute.push([ma, lyDo])],
    [refundModel, 'sumBySub', async () => over.daHoan || '0'],
    [refundModel, 'insert', async (data) => captured.refunds.push(data)],
    [refundModel, 'setProof', async (ma, data) => captured.proofWrites.push([ma, data])],
    [refundModel, 'resolveAccept', async (ma, ghiChu) => captured.resolve.push(['CHAP_NHAN', ma, ghiChu])],
    [refundModel, 'requestNewProof', async (ma, ghiChu) => captured.resolve.push(['YEU_CAU_CHUYEN_LAI', ma, ghiChu])],
    [refundModel, 'listExpiredForAuto', async () => over.expired || []],
    [refundModel, 'listForSan', async () => [refundRow()]],
    [refundModel, 'countForSan', async () => 1],
    [sanIncidentModel, 'list', async () => [incidentRow()]],
    [sanIncidentModel, 'count', async () => 1],
    [sanIncidentModel, 'lockIncident', async () => ({
      ycxlsc_kdl_ma: 'YCSC000001', ycxlsc_kdl_trangthaixuly: false, ...over.locked,
    })],
    [sanIncidentModel, 'markProcessed', async (ma) => captured.processed.push(ma)],
    [lookupModel, 'listKdl', async (params) => { captured.lookupParams = params; return [{
      kdl_ma: KDL, kdl_ten: 'Làng Du lịch Mỹ Khánh', kdl_email: 'mykhanh@example.com',
      kdl_danhgia: '4.50', kdl_theodoi: 12, dc_mota: 'Ấp Mỹ An', xa_ten: 'Mỹ Khánh', th_ten: 'Cần Thơ',
      so_don: 3, so_su_co: 1, kdl_hashpass: 'SECRET_HASH',
    }]; }],
    [lookupModel, 'countKdl', async (params) => { captured.lookupCountParams = params; return 1; }],
    [lookupModel, 'listKh', async () => [{
      kh_ma: KH, kh_ten: 'Nguyễn Văn A', kh_sdt: '0901234567', kh_email: 'a@example.com',
      kh_gioitinh: true, kh_ngaysinh: '1990-01-01', so_don: 2, so_su_co: 1, kh_matkhau: 'SECRET_HASH',
    }]],
    [lookupModel, 'countKh', async () => 1],
    [notification, 'notifyKh', async (payload) => captured.notifyKh.push(payload)],
    [notification, 'notifyKdl', async (payload) => captured.notifyKdl.push(payload)],
    [notification, 'notifySan', async (payload) => captured.notifySan.push(payload)],
    [db, 'connect', async () => fakeClient()],
  ];
}

function newCaptured() {
  return {
    incidents: [], proofs: [], refunds: [], confirm: [], dispute: [], proofWrites: [],
    resolve: [], processed: [], notifyKh: [], notifyKdl: [], notifySan: [],
  };
}

const incidentToken = (ma = 'YCSC000001') => encodeEntitySlug('su-co', ma);
const refundToken = (ma = 'HTKDL000001') => encodeEntitySlug('hoan-tien', ma);
const hdToken = encodeEntitySlug('don-hang', HD);
const kdlSlug = encodeEntitySlug('Làng Du lịch Mỹ Khánh', KDL);

test('5B.1 Báo sự cố: bắt buộc ảnh, chặn phần đơn chưa trả / đang có sự cố / tài khoản lạ', async () => {
  await assert.rejects(
    () => incidentService.reportIncident(KH, { hd_token: hdToken, kdl_slug: kdlSlug }, []),
    (err) => err.status === 422 && /ít nhất 1 ảnh/i.test(err.message)
  );

  const cases = [
    [{ status: 'CHO_THANH_TOAN' }, /đã thanh toán hoặc đã hoàn thành/],
    [{ hasOpen: true }, /đang có sự cố chờ Sàn xử lý/],
  ];
  for (const [over, pattern] of cases) {
    const captured = newCaptured();
    await withPatches(baseMocks(captured, over), async () => {
      await assert.rejects(
        () => incidentService.reportIncident(KH, {
          hd_token: hdToken, kdl_slug: kdlSlug, ycxlsc_kdl_ten: 'Sự cố',
          nhg_ma: payee.nhg_ma, ttnt_kh_sotaikhoan: payee.ttnt_kh_sotaikhoan,
        }, ['/uploads/incidents/a.jpg']),
        (err) => err.status === 409 && pattern.test(err.message)
      );
    });
    assert.equal(captured.incidents.length, 0);
  }

  const captured = newCaptured();
  await withPatches(baseMocks(captured), async () => {
    await assert.rejects(
      () => incidentService.reportIncident(KH, {
        hd_token: hdToken, kdl_slug: kdlSlug, ycxlsc_kdl_ten: 'Sự cố',
        nhg_ma: 'NHG000009', ttnt_kh_sotaikhoan: '0000000000',
      }, ['/uploads/incidents/a.jpg']),
      (err) => err.status === 422 && /không thuộc tài khoản/i.test(err.message)
    );
  });
  assert.equal(captured.incidents.length, 0);
});

test('5B.2 Báo sự cố thành công: sinh YCSC/MCSC, gửi thông báo, DTO ẩn mã nội bộ + có link KDL', async () => {
  const captured = newCaptured();
  const result = await withPatches(baseMocks(captured), () => incidentService.reportIncident(KH, {
    hd_token: hdToken, kdl_slug: kdlSlug, ycxlsc_kdl_ten: 'Dịch vụ không đúng mô tả',
    ycxlsc_kdl_mota: 'Phòng nghỉ không đúng ảnh',
    nhg_ma: payee.nhg_ma, ttnt_kh_sotaikhoan: payee.ttnt_kh_sotaikhoan,
  }, ['/uploads/incidents/a.jpg', '/uploads/incidents/b.jpg']));

  assert.equal(captured.incidents.length, 1);
  assert.equal(captured.incidents[0].ma, 'YCSC000001');
  assert.equal(captured.incidents[0].hd_kdl_ma, HD);
  assert.equal(captured.incidents[0].kdl_ma, KDL);
  assert.equal(captured.proofs.length, 2);
  assert.deepEqual(captured.proofs.map((p) => p.hinh_anh), ['/uploads/incidents/a.jpg', '/uploads/incidents/b.jpg']);
  assert.equal(captured.notifySan.length, 1);
  assert.equal(captured.notifyKdl[0].kdl_ma, KDL);
  assert.equal(captured.notifyKh.length, 0);

  const incident = result.su_co;
  assert.equal(incident.tieu_de, 'Dịch vụ không đúng mô tả');
  assert.equal(decodeEntitySlug(incident.kdl_slug), KDL);
  assert.equal(decodeEntitySlug(incident.hd_token), HD);
  assert.equal(decodeEntitySlug(incident.su_co_token), 'YCSC000001');
  assert.equal(incident.con_lai, '500000.00');
  assert.equal(incident.so_minh_chung, 1);
  const keys = Object.keys(incident);
  assert.ok(keys.every((key) => !key.endsWith('_ma')), `DTO lộ khóa nội bộ: ${keys.join(',')}`);
  assert.ok(!JSON.stringify(result).includes('SECRET'));
});

test('5B.3 DTO phiếu hoàn: hạn xác nhận = thoidiemchuyen + 72h, cờ đã hoàn khớp trạng thái', async () => {
  const pending = dto.mapRefund(refundRow({ ht_kdl_thoidiemchuyen: new Date('2026-12-20T02:00:00Z') }));
  assert.equal(pending.han_xac_nhan, '2026-12-23T02:00:00.000Z');
  assert.equal(pending.da_hoan_tien, false);
  assert.equal(pending.la_su_co, true);
  assert.equal(pending.ngan_hang.bin, '970416');
  assert.equal(decodeEntitySlug(pending.kdl_slug), KDL);
  assert.equal(decodeEntitySlug(pending.hd_token), HD);
  const keys = Object.keys(pending);
  assert.ok(keys.every((key) => !key.endsWith('_ma')), `DTO lộ khóa nội bộ: ${keys.join(',')}`);

  const done = dto.mapRefund(refundRow({ ht_kdl_trangthai: 'DA_HOAN_TIEN', ht_kdl_trangthaihoantien: true }));
  assert.equal(done.da_hoan_tien, true);
  assert.equal(dto.mapRefund(refundRow({ ycxlsc_kdl_ma: null })).la_su_co, false);
});

test('5B.4 Khách xác nhận nhận tiền: chỉ phiếu của mình & đúng trạng thái, đồng bộ Bẫy #21', async () => {
  const captured = newCaptured();
  const result = await withPatches(baseMocks(captured, {
    refund: { ht_kdl_trangthai: 'CHO_KHACH_XAC_NHAN', ht_kdl_thoidiemchuyen: new Date() },
  }), () => incidentService.confirmRefund(KH, refundToken()));

  assert.deepEqual(captured.confirm, ['HTKDL000001']);
  assert.equal(result.refund.da_hoan_tien, false);
  assert.equal(captured.notifyKdl[0].kdl_ma, KDL);
  assert.equal(captured.notifySan.length, 1);

  const wrongState = newCaptured();
  await withPatches(baseMocks(wrongState), async () => {
    await assert.rejects(
      () => incidentService.confirmRefund(KH, refundToken()),
      (err) => err.status === 409 && /chờ khách xác nhận/.test(err.message)
    );
  });
  assert.equal(wrongState.confirm.length, 0);

  const foreign = newCaptured();
  await withPatches(baseMocks(foreign, {
    refund: { kh_ma: 'KH000999', ht_kdl_trangthai: 'CHO_KHACH_XAC_NHAN' },
  }), async () => {
    await assert.rejects(
      () => incidentService.confirmRefund(KH, refundToken()),
      (err) => err.status === 403
    );
  });
  assert.equal(foreign.confirm.length, 0);
});

test('5B.5 Khách khiếu nại: ghi lý do + báo Sàn/KDL, sai trạng thái thì chặn 409', async () => {
  const captured = newCaptured();
  await withPatches(baseMocks(captured, {
    refund: { ht_kdl_trangthai: 'CHO_KHACH_XAC_NHAN' },
  }), () => incidentService.disputeRefund(KH, refundToken(), 'Tôi chưa nhận được tiền'));

  assert.deepEqual(captured.dispute, [['HTKDL000001', 'Tôi chưa nhận được tiền']]);
  assert.equal(captured.notifySan.length, 1);
  assert.match(captured.notifyKdl[0].noidung, /Tôi chưa nhận được tiền/);

  const captured2 = newCaptured();
  await withPatches(baseMocks(captured2, {
    refund: { ht_kdl_trangthai: 'KHIEU_NAI_CHUA_NHAN' },
  }), async () => {
    await assert.rejects(
      () => incidentService.disputeRefund(KH, refundToken(), 'Lý do'),
      (err) => err.status === 409
    );
  });
  assert.equal(captured2.dispute.length, 0);
});

test('5B.6 Sàn duyệt sự cố: chặn vượt số đã trả, hợp lệ thì lập phiếu CHO_CHUYEN_TIEN', async () => {
  const captured = newCaptured();
  await withPatches(baseMocks(captured, { daHoan: '450000.00' }), async () => {
    await assert.rejects(
      () => sanService.decideIncident(incidentToken(), {
        chap_nhan: true, so_tien_hoan: '100000.00', ghi_chu: 'Duyệt',
      }),
      (err) => err.status === 422 && /vượt quá số tiền/.test(err.message)
    );
  });
  assert.equal(captured.refunds.length, 0);
  assert.equal(captured.processed.length, 0);

  const ok = newCaptured();
  const result = await withPatches(baseMocks(ok, { daHoan: '300000.00' }), () => sanService.decideIncident(
    incidentToken(), { chap_nhan: true, so_tien_hoan: '200000.00', ghi_chu: 'Duyệt hoàn' }
  ));

  assert.equal(ok.refunds.length, 1);
  assert.equal(ok.refunds[0].ma, 'HTKDL000001');
  assert.equal(ok.refunds[0].sotien, '200000.00');
  assert.equal(ok.refunds[0].nhg_ma, payee.nhg_ma);
  assert.equal(ok.refunds[0].ycxlsc_kdl_ma, 'YCSC000001');
  assert.deepEqual(ok.processed, ['YCSC000001']);
  assert.equal(result.da_xu_ly, true);
  assert.equal(result.hoan_tien.trang_thai, 'CHO_CHUYEN_TIEN');

  const bad = newCaptured();
  await withPatches(baseMocks(bad), async () => {
    await assert.rejects(
      () => sanService.decideIncident(incidentToken(), { chap_nhan: true, so_tien_hoan: '10.00', nhg_ma: 'NHG000009', ttnt_kh_sotaikhoan: '0000000000' }),
      (err) => err.status === 422 && /không thuộc khách hàng/.test(err.message)
    );
  });
  assert.equal(bad.refunds.length, 0);
});

test('5B.7 Sàn từ chối sự cố: đánh dấu đã xử lý, không sinh phiếu hoàn', async () => {
  const captured = newCaptured();
  const result = await withPatches(baseMocks(captured), () => sanService.decideIncident(
    incidentToken(), { chap_nhan: false, ghi_chu: 'Ảnh không hợp lệ' }
  ));

  assert.deepEqual(result, { da_xu_ly: true, hoan_tien: null });
  assert.deepEqual(captured.processed, ['YCSC000001']);
  assert.equal(captured.refunds.length, 0);
  assert.match(captured.notifyKh[0].noidung, /Ảnh không hợp lệ/);
  assert.equal(captured.notifyKdl.length, 1);
});

test('5B.8 KDL lưu minh chứng: chặn KDL khác / sai trạng thái, hợp lệ thì báo khách + ảnh', async () => {
  const captured = newCaptured();
  await withPatches(baseMocks(captured, { refund: { kdl_ma: 'KDL000999' } }), async () => {
    await assert.rejects(
      () => kdlService.saveKdlProof(KDL, refundToken(), { ht_kdl_hinhanh: '/uploads/x.jpg' }),
      (err) => err.status === 403
    );
  });
  assert.equal(captured.proofWrites.length, 0);

  const captured2 = newCaptured();
  await withPatches(baseMocks(captured2, { refund: { ht_kdl_trangthai: 'DA_HOAN_TIEN' } }), async () => {
    await assert.rejects(
      () => kdlService.saveKdlProof(KDL, refundToken(), { ht_kdl_hinhanh: '/uploads/x.jpg' }),
      (err) => err.status === 409
    );
  });
  assert.equal(captured2.proofWrites.length, 0);

  const ok = newCaptured();
  await withPatches(baseMocks(ok), () => kdlService.saveKdlProof(KDL, refundToken(), {
    ht_kdl_hinhanh: '/uploads/bienlai.jpg', ht_kdl_ghichuchuyen: 'FT261220001',
  }));
  assert.equal(ok.proofWrites.length, 1);
  assert.deepEqual(ok.proofWrites[0][1], {
    nguoi_chuyen: 'KDL', hinh_anh: '/uploads/bienlai.jpg', ghichu: 'FT261220001',
  });
  assert.deepEqual(ok.notifyKh[0].images, ['/uploads/bienlai.jpg']);
});

test('5B.9 Sàn phân xử khiếu nại: chấp nhận thì chốt, yêu cầu chuyển lại thì về chờ chuyển tiền', async () => {
  const accept = newCaptured();
  await withPatches(baseMocks(accept, { refund: { ht_kdl_trangthai: 'KHIEU_NAI_CHUA_NHAN' } }), () =>
    sanService.resolveDispute(refundToken(), { ket_luan: 'CHAP_NHAN', ghi_chu: 'Biên lai hợp lệ' }));
  assert.deepEqual(accept.resolve, [['CHAP_NHAN', 'HTKDL000001', 'Biên lai hợp lệ']]);
  assert.equal(accept.notifyKh.length, 1);
  assert.equal(accept.notifyKdl.length, 1);

  const retry = newCaptured();
  await withPatches(baseMocks(retry, { refund: { ht_kdl_trangthai: 'KHIEU_NAI_CHUA_NHAN' } }), () =>
    sanService.resolveDispute(refundToken(), { ket_luan: 'YEU_CAU_CHUYEN_LAI', ghi_chu: 'Ảnh mờ' }));
  assert.deepEqual(retry.resolve, [['YEU_CAU_CHUYEN_LAI', 'HTKDL000001', 'Ảnh mờ']]);

  const wrong = newCaptured();
  await withPatches(baseMocks(wrong, { refund: { ht_kdl_trangthai: 'CHO_KHACH_XAC_NHAN' } }), async () => {
    await assert.rejects(
      () => sanService.resolveDispute(refundToken(), { ket_luan: 'CHAP_NHAN' }),
      (err) => err.status === 409
    );
  });
  assert.equal(wrong.resolve.length, 0);
});

test('5B.10 Tự chốt 72h: chỉ chốt phiếu quá hạn còn chờ khách xác nhận', async () => {
  const captured = newCaptured();
  const expired = { ht_kdl_ma: 'HTKDL000001' };
  const fresh = { ht_kdl_ma: 'HTKDL000002' };
  const alreadyDone = { ht_kdl_ma: 'HTKDL000003' };
  let call = 0;
  const rows = {
    HTKDL000001: refundRow({
      ht_kdl_ma: 'HTKDL000001', ht_kdl_trangthai: 'CHO_KHACH_XAC_NHAN',
      ht_kdl_thoidiemchuyen: new Date(Date.now() - 73 * HOUR),
    }),
    HTKDL000002: refundRow({
      ht_kdl_ma: 'HTKDL000002', ht_kdl_trangthai: 'CHO_KHACH_XAC_NHAN',
      ht_kdl_thoidiemchuyen: new Date(Date.now() - 2 * HOUR),
    }),
    HTKDL000003: refundRow({
      ht_kdl_ma: 'HTKDL000003', ht_kdl_trangthai: 'DA_HOAN_TIEN', ht_kdl_trangthaihoantien: true,
      ht_kdl_thoidiemchuyen: new Date(Date.now() - 99 * HOUR),
    }),
  };
  const overrides = [
    [refundModel, 'listExpiredForAuto', async () => [expired, fresh, alreadyDone]],
    [refundModel, 'find', async (ma) => { call += 1; return rows[ma]; }],
  ];
  const result = await withPatches(
    baseMocks(captured, { expired: [expired, fresh, alreadyDone] }).concat(overrides),
    () => incidentService.autoConfirmRefundsAfter72Hours()
  );

  assert.deepEqual(result, { da_chot: 1 });
  assert.deepEqual(captured.confirm, ['HTKDL000001']);
  assert.equal(captured.notifyKdl.length, 1);
  assert.equal(captured.notifySan.length, 1);
  assert.equal(call, 3);
});

test('5B.11 Tra cứu [SAN-11]: ẩn hash mật khẩu, lọc điểm đánh giá, loại tra cứu lạ bị 422', async () => {
  const captured = newCaptured();
  const kdlPage = await withPatches(baseMocks(captured), () => lookupService.lookup({ loai: 'kdl', danh_gia: '4' }));

  assert.equal(captured.lookupParams.danh_gia, '4');
  assert.equal(captured.lookupCountParams.danh_gia, '4');
  assert.equal(kdlPage.meta.total, 1);
  const row = kdlPage.items[0];
  assert.equal(row.kdl_ten, 'Làng Du lịch Mỹ Khánh');
  assert.equal(row.danh_gia, '4.50');
  assert.equal(decodeEntitySlug(row.kdl_slug), KDL);
  assert.ok(!JSON.stringify(kdlPage).includes('SECRET_HASH'));
  assert.ok(Object.keys(row).every((key) => !key.endsWith('_ma')), `DTO lộ khóa nội bộ: ${Object.keys(row).join(',')}`);

  const khPage = await withPatches(baseMocks(captured), () => lookupService.lookup({ loai: 'kh' }));
  assert.equal(khPage.items[0].kh_ten, 'Nguyễn Văn A');
  assert.ok(!JSON.stringify(khPage).includes('SECRET_HASH'));

  await withPatches(baseMocks(captured), async () => {
    await assert.rejects(
      () => lookupService.lookup({ loai: 'abc' }),
      (err) => err.status === 422 && /kdl hoặc kh/.test(err.message)
    );
  });
  const invalidRating = newCaptured();
  await withPatches(baseMocks(invalidRating), () => lookupService.lookup({ loai: 'kdl', danh_gia: '99' }));
  assert.equal(invalidRating.lookupParams.danh_gia, null);
});

test('5B.12 HTTP: chặn sai vai trò, token hỏng 404, validate 422, tra cứu & danh sách đúng', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const khToken = jwt.sign({ role: 'KH', kh_ma: KH }, env.JWT_SECRET);
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: KDL }, env.JWT_SECRET);
  const sanToken = jwt.sign({ role: 'SAN', stmdtdl_ma: 'STMDTDL000001' }, env.JWT_SECRET);
  const headers = (value) => ({ Authorization: `Bearer ${value}`, 'Content-Type': 'application/json' });
  const captured = newCaptured();

  try {
    await withPatches(baseMocks(captured), async () => {
      assert.equal((await fetch(`${base}/kh/su-co`)).status, 401);
      assert.equal((await fetch(`${base}/kh/su-co`, { headers: headers(kdlToken) })).status, 403);
      const mine = await fetch(`${base}/kh/su-co`, { headers: headers(khToken) });
      assert.equal(mine.status, 200);
      assert.equal((await mine.json()).data.items.length, 1);

      const badReport = await fetch(`${base}/kh/su-co`, {
        method: 'POST', headers: headers(khToken), body: JSON.stringify({}),
      });
      assert.equal(badReport.status, 422);

      const badConfirm = await fetch(`${base}/kh/hoan-tien/khong-hop-le/xac-nhan`, {
        method: 'POST', headers: headers(khToken),
      });
      assert.equal(badConfirm.status, 404);

      assert.equal((await fetch(`${base}/san/su-co`)).status, 401);
      assert.equal((await fetch(`${base}/san/su-co`, { headers: headers(khToken) })).status, 403);
      const sanList = await fetch(`${base}/san/su-co`, { headers: headers(sanToken) });
      assert.equal(sanList.status, 200);

      assert.equal((await fetch(`${base}/san/su-co/khong-hop-le`, {
        headers: headers(sanToken),
      })).status, 404);

      assert.equal((await fetch(`${base}/san/hoan-tien`, { headers: headers(sanToken) })).status, 200);

      const lookup = await fetch(`${base}/san/tai-khoan?loai=kdl&danh_gia=4`, { headers: headers(sanToken) });
      assert.equal(lookup.status, 200);
      const lookupBody = await lookup.json();
      assert.equal(lookupBody.data.items[0].danh_gia, '4.50');

      assert.equal((await fetch(`${base}/san/tai-khoan?loai=abc`, { headers: headers(sanToken) })).status, 422);

      const emptyDispute = await fetch(`${base}/kh/hoan-tien/${refundToken()}/khieu-nai`, {
        method: 'POST', headers: headers(khToken), body: JSON.stringify({ ly_do: '' }),
      });
      assert.equal(emptyDispute.status, 422);
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('5B.13 Bẫy #21: mọi câu chuyển trạng thái hoàn tiền đồng bộ ht_kdl_trangthaihoantien', () => {
  const cases = [
    ['setProof', 'CHO_KHACH_XAC_NHAN', 'FALSE'],
    ['confirm', 'DA_HOAN_TIEN', 'TRUE'],
    ['dispute', 'KHIEU_NAI_CHUA_NHAN', 'FALSE'],
    ['resolveAccept', 'DA_HOAN_TIEN', 'TRUE'],
    ['requestNewProof', 'CHO_CHUYEN_TIEN', 'FALSE'],
  ];
  for (const [fn, status, flag] of cases) {
    const sql = refundModel[fn].toString();
    assert.ok(sql.includes(`'${status}'`), `${fn} phải đặt trạng thái ${status}`);
    assert.match(
      sql,
      new RegExp(`ht_kdl_trangthaihoantien\\s*=\\s*${flag}`),
      `${fn} phải đồng bộ ht_kdl_trangthaihoantien = ${flag}`
    );
  }
});
