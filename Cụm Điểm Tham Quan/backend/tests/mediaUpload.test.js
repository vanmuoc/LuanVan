process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const env = require('../src/config/env');
const uploadFiles = require('../src/shared/utils/uploadFiles');
const uploadMw = require('../src/middlewares/upload');
const { validateDichVu, validateDiemThamQuan } = require('../src/validators/kdl/kdlProductValidator');
const { validateKdlVoucher, validateSanVoucher } = require('../src/validators/common/voucherValidator');
const mediaHelper = require('../src/services/kdl/kdlProductMediaHelper');
const { cleanupUploadedFiles } = require('../src/middlewares/errorHandler');

test('uploadFiles: chuẩn hóa tên file gốc an toàn và tách lại tên thân thiện', () => {
  const stored = uploadFiles.buildStoredFilename('Bảng giá dịch vụ 2027.pdf', '.pdf', true);
  assert.match(stored, /^[a-f0-9-]{8}__Bang_gia_dich_vu_2027\.pdf$/);
  assert.equal(uploadFiles.extractOriginalFilename(`/uploads/notifications/${stored}`), 'Bang_gia_dich_vu_2027.pdf');

  const uuidOnly = uploadFiles.buildStoredFilename('avatar.png', '.png', false);
  assert.match(uuidOnly, /^[a-f0-9-]{36}\.png$/);
  assert.equal(uploadFiles.extractOriginalFilename(`/uploads/kdl/${uuidOnly}`), uuidOnly);
});

test('uploadFiles: chặn path traversal và xóa file thật an toàn', () => {
  assert.equal(uploadFiles.resolveLocalUploadPath('/uploads/../../package.json'), null);
  assert.equal(uploadFiles.resolveLocalUploadPath('https://example.com/a.jpg'), null);
  assert.equal(uploadFiles.resolveLocalUploadPath('/uploads/'), null);

  const testDir = path.join(env.UPLOAD_DIR, '_tmp_test');
  fs.mkdirSync(testDir, { recursive: true });
  const target = path.join(testDir, 'sample.txt');
  fs.writeFileSync(target, 'hello');
  assert.equal(fs.existsSync(target), true);

  uploadFiles.unlinkLocalUpload('/uploads/_tmp_test/sample.txt');
  // unlink là async fire-and-forget nên dọn đồng bộ sau một nhịp kiểm tra
  return new Promise((resolve) => {
    setTimeout(() => {
      assert.equal(fs.existsSync(target), false);
      fs.rmSync(testDir, { recursive: true, force: true });
      resolve();
    }, 80);
  });
});

test('upload middleware: xuất đầy đủ uploader chuẩn cho ảnh, video, tài liệu và chặn .svg/.exe', () => {
  assert.equal(uploadMw.IMAGE_EXTS.has('.svg'), false);
  assert.equal(uploadMw.FILE_EXTS.has('.exe'), false);
  assert.equal(uploadMw.FILE_EXTS.has('.js'), false);
  assert.equal(uploadMw.FILE_EXTS.has('.pdf'), true);
  assert.equal(uploadMw.VIDEO_EXTS.has('.mov'), true);

  for (const fn of [
    'createImageUploader',
    'createKdlMediaUploader',
    'createProductMediaUploader',
    'createVoucherMediaUploader',
    'createCatalogIconUploader',
    'createIncidentProofUploader',
    'createReviewMediaUploader',
    'createNotificationUploader',
    'withUpload',
    'mapUploadedToBody',
    'enforceTypedSizeLimits',
  ]) {
    assert.equal(typeof uploadMw[fn], 'function', `Thiếu export upload.${fn}`);
  }
});

test('errorHandler cleanupUploadedFiles: tự xóa file rác khi request lỗi', () => {
  const dir = path.join(env.UPLOAD_DIR, '_tmp_cleanup');
  fs.mkdirSync(dir, { recursive: true });
  const f1 = path.join(dir, 'orphan.png');
  fs.writeFileSync(f1, 'fake');
  const req = { _uploadedFiles: [f1] };
  cleanupUploadedFiles(req);
  assert.deepEqual(req._uploadedFiles, []);
  return new Promise((resolve) => {
    setTimeout(() => {
      assert.equal(fs.existsSync(f1), false);
      fs.rmSync(dir, { recursive: true, force: true });
      resolve();
    }, 80);
  });
});

test('kdlProductValidator: parse được kdv_ma/khung_gio gửi qua FormData (JSON string hoặc mảng)', () => {
  const sampleShifts = JSON.stringify([
    { temp_id: 'tmp_1', kgpvkdl_ten: 'Ca trưa', kgpvkdl_batdau: '11:00', kgpvkdl_ketthuc: '14:00' },
  ]);
  const dv = validateDichVu({
    dvkdl_ten: 'Buffet trưa',
    dvkdl_sovetoidatrongngay: '50',
    dmdvkdl_ma: 'DMDV000001',
    ndv_ma: 'NDV000001',
    kdv_ma: JSON.stringify(['KDV000001', 'KDV000002']),
    khung_gio: sampleShifts,
  });
  assert.deepEqual(dv.kdv_ma, ['KDV000001', 'KDV000002']);
  assert.equal(dv.khung_gio.length, 1);
  assert.equal(dv.khung_gio[0].temp_id, 'tmp_1');

  const dtq = validateDiemThamQuan({
    dtq_ten: 'Vườn chim',
    dtq_sovetoidatrongngay: '100',
    dmdtq_ma: 'DMDTQ000001',
    kdv_ma: 'KDV000001',
    ldtq_ma: 'LDTQ000001',
    ndv_ma: 'NDV000002',
    khung_gio: sampleShifts,
  });
  assert.equal(dtq.khung_gio.length, 1);
  assert.equal(dtq.khung_gio[0].kgpvkdl_batdau, '11:00:00');
});

test('kdlProductMediaHelper: chuẩn hóa file upload & chặn link rỗng', () => {
  const res = mediaHelper.mergeMediaInput(
    { hinh_anh: [{ link: '/uploads/products/a.png', mota: 'Ảnh A' }] },
    {
      images: [{ _publicUrl: '/uploads/products/b.png', originalname: 'b.png' }],
      videos: [{ _publicUrl: '/uploads/products/c.mp4', originalname: 'intro.mp4' }],
    }
  );
  assert.equal(res.hinh_anh.length, 2);
  assert.equal(res.video.length, 1);
  assert.equal(res.video[0].link, '/uploads/products/c.mp4');

  assert.throws(
    () => mediaHelper.mergeMediaInput({ hinh_anh: [{ link: '   ' }] }),
    (err) => err.status === 422
  );
});

test('voucherValidator: giữ cờ remove_hinhanh / remove_video khi người dùng bấm gỡ file', () => {
  const kdlV = validateKdlVoucher({
    mgg_kdl_ten: 'Giảm 10%',
    mgg_kdl_phantram: 10,
    mgg_kdl_soluongconlai: 20,
    mgg_kdl_thoigianbatdau: '2026-12-26T08:00',
    mgg_kdl_thoigianketthuc: '2026-12-30T18:00',
    mgg_kdl_trangthai: 'true',
    remove_hinhanh: 'true',
  });
  assert.equal(kdlV.remove_hinhanh, true);

  const sanV = validateSanVoucher({
    mgg_san_ten: 'Toàn sàn 15%',
    mgg_san_mota: 'Áp dụng mọi đơn',
    mgg_san_phantramgiam: 15,
    mgg_san_soluongconlai: 100,
    mgg_san_thoidiembatdau: '2026-12-26T08:00',
    mgg_san_thoidiemketthuc: '2026-12-31T23:59',
    mgg_san_trangthai: true,
    remove_hinhanh: 'true',
    remove_video: 'true',
  });
  assert.equal(sanV.remove_hinhanh, true);
  assert.equal(sanV.remove_video, true);
});
