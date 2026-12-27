process.env.NODE_ENV = 'test';

/**
 * Gói 6A - Đánh giá 3 bảng + đồng bộ điểm sao, phản hồi KDL, hộp thư & gửi thông báo.
 * Mock tầng model (không dùng DB thật), 1 test HTTP chạy Express thật.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const db = require('../src/config/db');

const reviewModel = require('../src/models/common/reviewModel');
const reviewRead = require('../src/models/common/reviewReadModel');
const rating = require('../src/models/common/ratingSyncModel');
const inboxModel = require('../src/models/common/inboxModel');
const notification = require('../src/shared/services/notificationService');

const reviewService = require('../src/services/common/reviewService');
const reviewPublic = require('../src/services/common/reviewPublicService');
const inbox = require('../src/services/common/inboxBroadcastService');
const { encodeEntitySlug, decodeEntitySlug } = require('../src/shared/utils/slugToken');

const KH = 'KH000001';
const KDL = 'KDL000001';
const SAN = 'SAN000001';
const HD = 'HD000001';
const LT = 'LT000001';
const DV = 'DV000001';
const DTQ = 'DTQ000001';
const tokenOf = (value) => encodeEntitySlug('muc', value);
const reviewToken = (loai, hd, ma) => encodeEntitySlug('danh-gia', `${loai}|${hd}|${ma}`);

function fakeClient(captured) {
  return {
    query: async (sql, params) => { captured.sql.push({ sql, params }); return { rows: [], rowCount: 0 }; },
    release: () => { captured.released += 1; },
  };
}

function newCaptured() {
  return {
    sql: [], released: 0,
    insertDv: [], insertDtq: [], insertPv: [],
    replyDv: [], replyDtq: [], replyPv: [],
    syncKdl: [], syncDv: [], syncDtq: [],
    notifyKdl: [], notifyKh: [], notifySan: [],
    listArgs: null, listFilters: null,
    followerDays: [], marked: [],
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

function dvRow(over = {}) { return { dvkdl_ma: DV, dvkdl_ten: 'Dịch vụ A', ...over }; }
function dtqRow(over = {}) { return { dtq_ma: DTQ, dtq_ten: 'Điểm B', ...over }; }

function reviewRow(over = {}) {
  return {
    loai: 'dich-vu', doi_tuong_ma: DV, doi_tuong_ten: 'Dịch vụ A', sao: 2,
    noidung: 'Khá ổn', hinhanh: '/uploads/reviews/a.jpg', video: null,
    thoidiem: new Date('2026-12-20T01:00:00Z'),
    noidungphanhoi: null, thoidiemphanhoi: null,
    hd_kdl_ma: HD, kh_ten: 'Nguyễn Văn An', ...over,
  };
}

function publicRow(over = {}) {
  return {
    sao: 5, noidung: 'Tuyệt vời', hinhanh: null, video: null,
    thoidiem: new Date('2026-12-20T01:00:00Z'),
    noidungphanhoi: 'Cảm ơn bạn', thoidiemphanhoi: new Date('2026-12-21T01:00:00Z'),
    kh_ten: 'Trần Thị Bình', ...over,
  };
}

function inboxRow(over = {}) {
  return {
    ma: 'TB000001', ten: 'Thông báo', noidung: 'Nội dung', thoidiem: new Date('2026-12-20T01:00:00Z'),
    da_xem: false, thoidiem_xem: null,
    files: ['/uploads/notifications/a.pdf'], images: [{ link: '/uploads/notifications/a.jpg', mota: 'ảnh' }],
    ...over,
  };
}

function summary(over = {}) {
  return {
    so_danh_gia: 3, diem_trung_binh: '4.33',
    sao_1: 0, sao_2: 1, sao_3: 0, sao_4: 0, sao_5: 2, ...over,
  };
}

function modelMocks(captured, over = {}) {
  return [
    // reviewModel
    [reviewModel, 'findOwnedOrder', async () => (over.order === undefined ? { hd_kdl_ma: HD, lt_ma: LT } : over.order)],
    [reviewModel, 'findSubStatus', async () => (over.sub === undefined ? { ttd_ma: 'HOAN_THANH' } : over.sub)],
    [reviewModel, 'findKdlBrief', async () => (over.kdl === undefined ? { kdl_ma: KDL, kdl_ten: 'Mỹ Khánh' } : over.kdl)],
    [reviewModel, 'listEligibleDv', async () => over.dvList ?? [dvRow()]],
    [reviewModel, 'listEligibleDtq', async () => over.dtqList ?? [dtqRow()]],
    [reviewModel, 'reviewedDv', async () => over.reviewedDv ?? []],
    [reviewModel, 'reviewedDtq', async () => over.reviewedDtq ?? []],
    [reviewModel, 'hasServiceReview', async () => over.hasService ?? false],
    [reviewModel, 'insertDvReview', async (data) => { captured.insertDv.push(data); if (over.insertError) throw over.insertError; }],
    [reviewModel, 'insertDtqReview', async (data) => { captured.insertDtq.push(data); if (over.insertError) throw over.insertError; }],
    [reviewModel, 'insertServiceReview', async (data) => { captured.insertPv.push(data); if (over.insertError) throw over.insertError; }],
    [reviewModel, 'findDvReview', async () => (over.findDv === undefined ? { dvkdl_ma: DV } : over.findDv)],
    [reviewModel, 'findDtqReview', async () => (over.findDtq === undefined ? { dtq_ma: DTQ } : over.findDtq)],
    [reviewModel, 'replyDvReview', async (...args) => captured.replyDv.push(args)],
    [reviewModel, 'replyDtqReview', async (...args) => captured.replyDtq.push(args)],
    [reviewModel, 'replyServiceReview', async (...args) => captured.replyPv.push(args)],
    // reviewRead
    [reviewRead, 'listKdlReviews', async (...args) => {
      captured.listArgs = args;
      captured.listFilters = args[1];
      return over.listRows ?? [reviewRow()];
    }],
    [reviewRead, 'countKdlReviews', async () => over.total ?? 1],
    [reviewRead, 'findKdlEntity', async () => (over.kdlEntity === undefined ? { kdl_ma: KDL, kdl_ten: 'Mỹ Khánh' } : over.kdlEntity)],
    [reviewRead, 'findDvEntity', async () => (over.dvEntity === undefined
      ? { dvkdl_ma: DV, dvkdl_ten: 'Dịch vụ A', kdl_ma: KDL, kdl_ten: 'Mỹ Khánh' } : over.dvEntity)],
    [reviewRead, 'findDtqEntity', async () => (over.dtqEntity === undefined
      ? { dtq_ma: DTQ, dtq_ten: 'Điểm B', kdl_ma: KDL, kdl_ten: 'Mỹ Khánh' } : over.dtqEntity)],
    [reviewRead, 'listPublicKdl', async () => over.publicRows ?? [reviewRow(), publicRow()]],
    [reviewRead, 'countPublicKdl', async () => over.publicTotal ?? 2],
    [reviewRead, 'listPublicDv', async () => over.publicRows ?? [publicRow()]],
    [reviewRead, 'countPublicDv', async () => over.publicTotal ?? 1],
    [reviewRead, 'listPublicDtq', async () => over.publicRows ?? [publicRow()]],
    [reviewRead, 'countPublicDtq', async () => over.publicTotal ?? 1],
    [reviewRead, 'summaryKdl', async () => over.summary ?? summary()],
    [reviewRead, 'summaryDv', async () => over.summary ?? summary()],
    [reviewRead, 'summaryDtq', async () => over.summary ?? summary()],
    // rating
    [rating, 'syncKdlRating', async (ma) => captured.syncKdl.push(ma)],
    [rating, 'syncDvCategoryRating', async (ma) => captured.syncDv.push(ma)],
    [rating, 'syncDtqCategoryRating', async (ma) => captured.syncDtq.push(ma)],
    [rating, 'countKdlLow', async () => over.kdlLow ?? 0],
    [rating, 'countDvLow', async () => over.dvLow ?? 0],
    [rating, 'countDtqLow', async () => over.dtqLow ?? 0],
    // notification
    [notification, 'notifyKdl', async (payload) => captured.notifyKdl.push(payload)],
    [notification, 'notifyKh', async (payload) => captured.notifyKh.push(payload)],
    [notification, 'notifySan', async (payload) => captured.notifySan.push(payload)],
    // inboxModel
    [inboxModel, 'listKh', async (...args) => { captured.listArgs = args; return over.inboxItems ?? [inboxRow()]; }],
    [inboxModel, 'listKdl', async (...args) => { captured.listArgs = args; return over.inboxItems ?? [inboxRow()]; }],
    [inboxModel, 'listSan', async (...args) => { captured.listArgs = args; return over.inboxItems ?? [inboxRow()]; }],
    [inboxModel, 'countKh', async () => over.inboxTotal ?? 1],
    [inboxModel, 'countKdl', async () => over.inboxTotal ?? 1],
    [inboxModel, 'countSan', async () => over.inboxTotal ?? 1],
    [inboxModel, 'unreadKh', async () => over.unread ?? 4],
    [inboxModel, 'unreadKdl', async () => over.unread ?? 4],
    [inboxModel, 'unreadSan', async () => over.unread ?? 4],
    [inboxModel, 'markKhRead', async (...args) => { captured.marked.push(args); return over.markOk ?? true; }],
    [inboxModel, 'markKdlRead', async (...args) => { captured.marked.push(args); return over.markOk ?? true; }],
    [inboxModel, 'markSanRead', async (...args) => { captured.marked.push(args); return over.markOk ?? true; }],
    [inboxModel, 'markKhAll', async () => over.markedAll ?? 3],
    [inboxModel, 'markKdlAll', async () => over.markedAll ?? 3],
    [inboxModel, 'markSanAll', async () => over.markedAll ?? 3],
    [inboxModel, 'listFollowers', async (ma, days) => {
      captured.followerDays.push([ma, days]);
      return over.followers ?? [{ kh_ma: KH, kh_ten: 'Nguyễn Văn An' }, { kh_ma: 'KH000002', kh_ten: 'Trần Bình' }];
    }],
    [inboxModel, 'listKdlRecipients', async () => over.kdlRecipients ?? [{ ma: KDL, ten: 'Mỹ Khánh' }]],
    [inboxModel, 'listKhRecipients', async () => over.khRecipients ?? [{ ma: KH, ten: 'Nguyễn Văn An' }]],
    [inboxModel, 'findKdlByMa', async (ma) => (over.kdlFound === undefined ? { kdl_ma: ma, kdl_ten: 'Mỹ Khánh' } : over.kdlFound)],
    [inboxModel, 'findKhByMa', async (ma) => (over.khFound === undefined ? { kh_ma: ma, kh_ten: 'Nguyễn Văn An' } : over.khFound)],
    [db, 'connect', async () => fakeClient(captured)],
  ];
}

const expectError = (status, code) => (err) => {
  assert.equal(err.status, status);
  assert.equal(err.code, code);
  return true;
};

test('6A.1 KH: điều kiện đánh giá theo hóa đơn + trạng thái HOÀN THÀNH + mục đã check-in', async () => {
  const captured = newCaptured();
  await withPatches(modelMocks(captured, { reviewedDv: [DV] }), async () => {
    const data = await reviewService.getEligibility(KH, { hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL) });
    assert.equal(data.da_hoan_thanh, true);
    assert.equal(data.phuc_vu.da_danh_gia, false);
    assert.equal(data.muc.length, 2);
    assert.equal(data.muc[0].da_danh_gia, true);
    assert.equal(data.muc[1].da_danh_gia, false);
    const json = JSON.stringify(data);
    assert.ok(!json.includes('dvkdl_ma'));
    assert.ok(!json.includes('dtq_ma'));
    assert.ok(data.kdl.slug.includes('~'));
  });

  await withPatches(modelMocks(newCaptured(), { order: null }), async () => {
    await assert.rejects(
      () => reviewService.getEligibility(KH, { hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL) }),
      expectError(404, 'NOT_FOUND')
    );
  });

  await withPatches(modelMocks(newCaptured(), { sub: { ttd_ma: 'DA_THANH_TOAN' } }), async () => {
    const data = await reviewService.getEligibility(KH, { hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL) });
    assert.equal(data.da_hoan_thanh, false);
    assert.deepEqual(data.muc, []);
  });
});

test('6A.2 KH tạo đánh giá: ghi 3 bảng, đồng bộ sao, cảnh báo thấp, chặn trùng/không đủ điều kiện', async () => {
  const captured = newCaptured();
  await withPatches(modelMocks(captured, { dvLow: 3 }), async () => {
    const res = await reviewService.createReview(KH, {
      hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL), loai: 'dich-vu', slug: tokenOf(DV),
      sao: 2, noidung: 'Chưa tốt',
    });
    assert.equal(res.loai, 'dich-vu');
    assert.equal(captured.insertDv.length, 1);
    assert.deepEqual(captured.syncKdl, [KDL]);
    assert.deepEqual(captured.syncDv, [DV]);
    assert.equal(captured.notifyKdl.length, 1);
    assert.equal(captured.notifyKdl[0].kdl_ma, KDL);
    assert.equal(captured.notifySan.length, 1);
    assert.match(captured.sql.map((x) => x.sql).join(' '), /COMMIT/);
  });

  await withPatches(modelMocks(newCaptured()), async () => {
    await reviewService.createReview(KH, {
      hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL), loai: 'khu-du-lich', slug: tokenOf(KDL), sao: 5,
    });
  });

  const c2 = newCaptured();
  await withPatches(modelMocks(c2, { reviewedDv: [DV] }), async () => {
    await assert.rejects(
      () => reviewService.createReview(KH, {
        hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL), loai: 'dich-vu', slug: tokenOf(DV), sao: 4,
      }),
      expectError(409, 'DUPLICATE_RESOURCE')
    );
    assert.equal(c2.insertDv.length, 0);
  });

  await withPatches(modelMocks(newCaptured(), { insertError: Object.assign(new Error('dup'), { code: '23505' }) }), async () => {
    await assert.rejects(
      () => reviewService.createReview(KH, {
        hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL), loai: 'diem-tham-quan', slug: tokenOf(DTQ), sao: 3,
      }),
      expectError(409, 'DUPLICATE_RESOURCE')
    );
  });

  await withPatches(modelMocks(newCaptured(), { sub: { ttd_ma: 'DA_THANH_TOAN' } }), async () => {
    await assert.rejects(
      () => reviewService.createReview(KH, {
        hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL), loai: 'khu-du-lich', slug: tokenOf(KDL), sao: 5,
      }),
      expectError(422, 'VALIDATION_ERROR')
    );
  });

  await withPatches(modelMocks(newCaptured(), { dvList: [dvRow({ dvkdl_ma: 'DV_KHAC' })] }), async () => {
    await assert.rejects(
      () => reviewService.createReview(KH, {
        hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL), loai: 'dich-vu', slug: tokenOf(DV), sao: 4,
      }),
      expectError(422, 'VALIDATION_ERROR')
    );
  });

  await withPatches(modelMocks(newCaptured(), { hasService: true }), async () => {
    await assert.rejects(
      () => reviewService.createReview(KH, {
        hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL), loai: 'khu-du-lich', slug: tokenOf(KDL), sao: 4,
      }),
      expectError(409, 'DUPLICATE_RESOURCE')
    );
  });

  await withPatches(modelMocks(newCaptured(), { order: null }), async () => {
    await assert.rejects(
      () => reviewService.createReview(KH, {
        hd_token: tokenOf(HD), kdl_slug: tokenOf(KDL), loai: 'khu-du-lich', slug: tokenOf(KDL), sao: 4,
      }),
      expectError(404, 'NOT_FOUND')
    );
  });
});

test('6A.3 KDL: danh sách gộp 3 bảng, lọc loại/sao/trạng thái, che tên, không lộ *_ma', async () => {
  const captured = newCaptured();
  await withPatches(modelMocks(captured, { total: 7 }), async () => {
    const data = await reviewService.listKdlReviews(KDL, {
      loai: 'dich-vu', sao: '2', trang_thai: 'chua', page: '2', pageSize: '5',
    });
    assert.deepEqual(captured.listFilters, { loai: 'dich-vu', sao: 2, trang_thai: 'chua' });
    assert.equal(captured.listArgs[2], 5);
    assert.equal(captured.listArgs[3], 5);
    assert.equal(data.items.length, 1);
    assert.equal(data.items[0].ten_khach, 'Nguyễn *** An');
    assert.ok(data.items[0].token.includes('~'));
    assert.equal(data.meta.total, 7);
    const json = JSON.stringify(data);
    assert.ok(!json.includes('hd_kdl_ma'));
    assert.ok(!json.includes('doi_tuong_ma'));
  });

  const empty = newCaptured();
  await withPatches(modelMocks(empty), async () => {
    await reviewService.listKdlReviews(KDL, { loai: 'la', sao: '9', trang_thai: 'xyz' });
    assert.deepEqual(empty.listFilters, { loai: null, sao: null, trang_thai: null });
  });
});

test('6A.4 KDL phản hồi: chỉ đúng KDL sở hữu, chỉ cập nhật nội dung phản hồi', async () => {
  const captured = newCaptured();
  await withPatches(modelMocks(captured), async () => {
    const res = await reviewService.replyReview(KDL, reviewToken('dich-vu', HD, DV), { noidungphanhoi: 'Cảm ơn bạn' });
    assert.equal(res.da_phan_hoi, true);
    assert.deepEqual(captured.replyDv, [[HD, DV, 'Cảm ơn bạn']]);
  });

  const c2 = newCaptured();
  await withPatches(modelMocks(c2, { hasService: true }), async () => {
    await reviewService.replyReview(KDL, reviewToken('phuc-vu', HD, KDL), { noidungphanhoi: 'Ghi nhận' });
    assert.deepEqual(c2.replyPv, [[HD, KDL, 'Ghi nhận']]);
  });

  await withPatches(modelMocks(newCaptured(), { findDv: null }), async () => {
    await assert.rejects(
      () => reviewService.replyReview(KDL, reviewToken('dich-vu', HD, DV), { noidungphanhoi: 'x' }),
      expectError(404, 'NOT_FOUND')
    );
  });

  await withPatches(modelMocks(newCaptured()), async () => {
    await assert.rejects(
      () => reviewService.replyReview(KDL, 'token-hong', { noidungphanhoi: 'x' }),
      expectError(404, 'NOT_FOUND')
    );
  });
});

test('6A.5 Công khai: đánh giá theo loại + slug, thống kê sao, che tên, không lộ *_ma', async () => {
  const captured = newCaptured();
  await withPatches(modelMocks(captured), async () => {
    const data = await reviewPublic.listPublic('khu-du-lich', tokenOf(KDL), { page: '1' });
    assert.equal(data.ten, 'Mỹ Khánh');
    assert.equal(data.diem_trung_binh, 4.33);
    assert.equal(data.phan_bo[2], 1);
    assert.equal(data.items.length, 2);
    assert.equal(data.items[1].ten_khach, 'Trần *** Bình');
    assert.ok(data.items[1].phan_hoi.noidung);
    const json = JSON.stringify(data);
    assert.ok(!json.includes('hd_kdl_ma'));
    assert.ok(!json.includes('kdl_ma'));
  });

  await withPatches(modelMocks(newCaptured()), async () => {
    const dv = await reviewPublic.listPublic('dich-vu', tokenOf(DV));
    assert.equal(dv.ten, 'Dịch vụ A');
    const dtq = await reviewPublic.listPublic('diem-tham-quan', tokenOf(DTQ));
    assert.equal(dtq.ten, 'Điểm B');
  });

  await withPatches(modelMocks(newCaptured(), { kdlEntity: null }), async () => {
    await assert.rejects(() => reviewPublic.listPublic('khu-du-lich', tokenOf(KDL)), expectError(404, 'NOT_FOUND'));
  });

  await withPatches(modelMocks(newCaptured()), async () => {
    await assert.rejects(() => reviewPublic.listPublic('sai-loai', tokenOf(KDL)), expectError(404, 'NOT_FOUND'));
  });
});

test('6A.6 Hộp thư: đúng chủ sở hữu, lọc chưa đọc, đánh dấu đọc, token không lộ *_ma', async () => {
  const captured = newCaptured();
  await withPatches(modelMocks(captured, { inboxTotal: 2 }), async () => {
    const data = await inbox.listInbox('kh', KH, { trang_thai: 'chua', page: '1' });
    assert.equal(captured.listArgs[0], KH);
    assert.equal(captured.listArgs[1], true);
    assert.equal(data.items[0].token.includes('~'), true);
    assert.equal(decodeEntitySlug(data.items[0].token), 'TB000001');
    assert.deepEqual(data.items[0].files, ['/uploads/notifications/a.pdf']);
    const json = JSON.stringify(data);
    assert.ok(!json.includes('"ma"'));
    assert.ok(!json.includes('kh_ma'));
  });

  await withPatches(modelMocks(newCaptured()), async () => {
    const unread = await inbox.unreadCount('kdl', KDL);
    assert.deepEqual(unread, { so_chua_doc: 4 });
  });

  const c2 = newCaptured();
  await withPatches(modelMocks(c2), async () => {
    const res = await inbox.markRead('san', SAN, tokenOf('TB000001'));
    assert.deepEqual(res, { da_xem: true });
    assert.deepEqual(c2.marked[0], [SAN, 'TB000001']);
  });

  await withPatches(modelMocks(newCaptured(), { markOk: false }), async () => {
    await assert.rejects(() => inbox.markRead('kh', KH, tokenOf('TB000001')), expectError(404, 'NOT_FOUND'));
  });

  await withPatches(modelMocks(newCaptured()), async () => {
    assert.deepEqual(await inbox.markAllRead('kh', KH), { so_dong: 3 });
    await assert.rejects(() => inbox.listInbox('xx', KH), expectError(404, 'NOT_FOUND'));
  });
});

test('6A.7 KDL gửi thông báo: chỉ người theo dõi, lọc 30/90 ngày, chặn nhóm rỗng', async () => {
  const captured = newCaptured();
  await withPatches(modelMocks(captured), async () => {
    const audience = await inbox.kdlAudience(KDL, '30');
    assert.deepEqual(captured.followerDays[0], [KDL, 30]);
    assert.equal(audience.so_luong, 2);
    assert.equal(audience.items[0].ten, 'Nguyễn *** An');
    assert.ok(!JSON.stringify(audience).includes('KH000001'));

    const res = await inbox.kdlBroadcast(KDL, { nhom: '90', tieu_de: 'Ưu đãi', noidung: 'Nội dung' }, ['/a.pdf'], ['/a.jpg']);
    assert.equal(res.so_nguoi_nhan, 2);
    assert.deepEqual(captured.followerDays[1], [KDL, 90]);
    assert.equal(captured.notifyKh.length, 2);
    assert.deepEqual(captured.notifyKh[0].files, ['/a.pdf']);
    assert.deepEqual(captured.notifyKh[0].images, ['/a.jpg']);
  });

  await withPatches(modelMocks(newCaptured(), { followers: [] }), async () => {
    await assert.rejects(
      () => inbox.kdlBroadcast(KDL, { nhom: 'tat_ca', tieu_de: 'x', noidung: 'y' }),
      expectError(422, 'VALIDATION_ERROR')
    );
  });
});

test('6A.8 Sàn gửi thông báo: người nhận dạng slug, gửi 1 người / toàn bộ KDL / toàn bộ KH', async () => {
  const captured = newCaptured();
  await withPatches(modelMocks(captured), async () => {
    const recipients = await inbox.sanRecipients({ doi_tuong: 'kdl', q: 'Mỹ' });
    assert.equal(recipients.items[0].ten, 'Mỹ Khánh');
    assert.ok(recipients.items[0].slug.includes('~'));
    assert.ok(!JSON.stringify(recipients).includes('KDL000001'));

    const one = await inbox.sanBroadcast({ doi_tuong: 'kdl', pham_vi: 'mot', nguoi_nhan: tokenOf(KDL), tieu_de: 'A', noidung: 'B' });
    assert.equal(one.so_nguoi_nhan, 1);
    assert.equal(captured.notifyKdl[0].kdl_ma, KDL);

    const allKh = await inbox.sanBroadcast({ doi_tuong: 'kh', pham_vi: 'tat_ca', tieu_de: 'A', noidung: 'B' });
    assert.equal(allKh.so_nguoi_nhan, 1);
    assert.equal(captured.notifyKh[0].kh_ma, KH);
  });

  await withPatches(modelMocks(newCaptured(), { khFound: null }), async () => {
    await assert.rejects(
      () => inbox.sanBroadcast({ doi_tuong: 'kh', pham_vi: 'mot', nguoi_nhan: tokenOf(KH), tieu_de: 'A', noidung: 'B' }),
      expectError(404, 'NOT_FOUND')
    );
  });
});

test('6A.9 HTTP: phân quyền, validate 422, công khai 200/404, hộp thư không lộ *_ma, chặn upload sai loại', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  const khToken = jwt.sign({ role: 'KH', kh_ma: KH }, env.JWT_SECRET);
  const kdlToken = jwt.sign({ role: 'KDL', kdl_ma: KDL }, env.JWT_SECRET);
  const sanToken = jwt.sign({ role: 'SAN', stmdtdl_ma: SAN }, env.JWT_SECRET);
  const headers = (value) => ({ Authorization: `Bearer ${value}`, 'Content-Type': 'application/json' });
  const captured = newCaptured();

  try {
    await withPatches(modelMocks(captured), async () => {
      assert.equal((await fetch(`${base}/kh/danh-gia/kha-thi`)).status, 401);
      assert.equal((await fetch(`${base}/kdl/danh-gia`, { headers: headers(khToken) })).status, 403);
      assert.equal((await fetch(`${base}/san/thong-bao`, { headers: headers(kdlToken) })).status, 403);

      const bad = await fetch(`${base}/kh/danh-gia`, {
        method: 'POST', headers: headers(khToken), body: JSON.stringify({}),
      });
      assert.equal(bad.status, 422);

      const badFile = new FormData();
      badFile.append('hd_token', tokenOf(HD));
      badFile.append('kdl_slug', tokenOf(KDL));
      badFile.append('loai', 'khu-du-lich');
      badFile.append('sao', '5');
      badFile.append('images', new Blob(['x'], { type: 'text/plain' }), 'x.txt');
      const upload = await fetch(`${base}/kh/danh-gia`, {
        method: 'POST', headers: { Authorization: `Bearer ${khToken}` }, body: badFile,
      });
      assert.equal(upload.status, 422);

      const kdlList = await fetch(`${base}/kdl/danh-gia?loai=dich-vu`, { headers: headers(kdlToken) });
      assert.equal(kdlList.status, 200);
      const kdlBody = await kdlList.json();
      assert.equal(kdlBody.data.length, 1);
      assert.ok(!JSON.stringify(kdlBody).includes('hd_kdl_ma'));

      const publicOk = await fetch(`${base}/public/danh-gia/khu-du-lich/${encodeURIComponent(tokenOf(KDL))}`);
      assert.equal(publicOk.status, 200);
      const publicBody = await publicOk.json();
      assert.equal(publicBody.data.diem_trung_binh, 4.33);

      const publicBad = await fetch(`${base}/public/danh-gia/sai-loai/${encodeURIComponent(tokenOf(KDL))}`);
      assert.equal(publicBad.status, 404);

      const inboxList = await fetch(`${base}/kh/thong-bao`, { headers: headers(khToken) });
      assert.equal(inboxList.status, 200);
      const inboxBody = await inboxList.json();
      assert.ok(inboxBody.data[0].token.includes('~'));
      assert.ok(!JSON.stringify(inboxBody).includes('"ma"'));

      const recipients = await fetch(`${base}/san/gui-thong-bao/nguoi-nhan?doi_tuong=kdl`, { headers: headers(sanToken) });
      assert.equal(recipients.status, 200);
      const recipientBody = await recipients.json();
      assert.ok(recipientBody.data.items[0].slug.includes('~'));
      assert.ok(!JSON.stringify(recipientBody).includes('KDL000001'));

      const badBroadcast = await fetch(`${base}/kdl/thong-bao-khach`, {
        method: 'POST', headers: headers(kdlToken), body: JSON.stringify({}),
      });
      assert.equal(badBroadcast.status, 422);
    });
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
});
