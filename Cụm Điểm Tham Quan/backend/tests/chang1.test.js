process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const app = require('../src/app');
const { toCents, fromCents, multiplyPercent, maxZero } = require('../src/shared/utils/money');
const { encodeEntitySlug, decodeEntitySlug } = require('../src/shared/utils/slugToken');
const rateLimiter = require('../src/shared/utils/rateLimiter');
const { nextCode } = require('../src/shared/utils/codeGenerator');
const {
  validateKhRegister,
  validateKhBankAccount,
} = require('../src/validators/kh/khAuthValidator');
const {
  validateKdlRegister,
  validateKdlBankAccount,
} = require('../src/validators/kdl/kdlAuthValidator');
const { validateSanBankAccount } = require('../src/validators/san/sanAuthValidator');
const danhMucChungModel = require('../src/models/common/danhMucChungModel');
const kdlBankService = require('../src/services/kdl/kdlBankService');
const sanService = require('../src/services/san/sanService');

test('1. Money BigInt utility: tính tiền chính xác tuyệt đối không sai số float', () => {
  assert.equal(toCents('150000.50'), 15000050n);
  assert.equal(fromCents(toCents('0.10') + toCents('0.20')), '0.30');
  assert.equal(fromCents(multiplyPercent('250000.00', '12.50')), '31250.00');
  assert.equal(maxZero(-500n), 0n);
});

test('2. SlugToken AES-256-GCM: mã hóa hai chiều không lộ *_ma trên URL', () => {
  const slug = encodeEntitySlug('Làng Du lịch Mỹ Khánh', 'KDL000001');
  assert.ok(slug.startsWith('lang-du-lich-my-khanh~'));
  assert.ok(!slug.includes('KDL000001'));
  assert.equal(decodeEntitySlug(slug), 'KDL000001');
  assert.throws(() => decodeEntitySlug('lang-du-lich~badtoken'), (err) => err.status === 404);
});

test('3. RateLimiter: đăng nhập sai 5 lần liên tiếp bị khóa tạm 15 phút (429 RATE_LIMITED)', () => {
  rateLimiter.clearAllLocks();
  for (let i = 0; i < 5; i += 1) {
    rateLimiter.assertNotLocked('KH', '0912345678');
    rateLimiter.recordFailure('KH', '0912345678');
  }
  assert.throws(
    () => rateLimiter.assertNotLocked('KH', '0912345678'),
    (err) => err.status === 429 && err.code === 'RATE_LIMITED'
  );
  rateLimiter.resetFailures('KH', '0912345678');
  assert.doesNotThrow(() => rateLimiter.assertNotLocked('KH', '0912345678'));
});

test('4. CodeGenerator whitelist: chặn tuyệt đối bảng/cột ngoài danh sách trắng', async () => {
  await assert.rejects(
    () => nextCode('X', 'malicious_table; DROP TABLE khachhang', 'id'),
    /Unsupported code target/
  );
});

test('5. Validators: chuẩn hóa SĐT VN, mật khẩu chữ+số, GPS và tên chủ TK IN HOA không dấu', () => {
  assert.throws(() => validateKhRegister({ kh_ten: 'A', kh_sdt: '12345', mat_khau: 'Abc12345' }), (e) => e.status === 422);
  assert.throws(() => validateKhRegister({ kh_ten: 'A', kh_sdt: '0912345678', mat_khau: 'khongcoso' }), (e) => e.status === 422);

  const bankKh = validateKhBankAccount({
    nhg_ma: 'NHG000001',
    ttnt_kh_sotaikhoan: ' 9876543210 ',
    ttnt_kh_tenchutaikhoan: 'Nguyễn Đặng Minh Khôi',
    ttnt_kh_macdinh: true,
  });
  assert.equal(bankKh.ttnt_kh_sotaikhoan, '9876543210');
  assert.equal(bankKh.ttnt_kh_tenchutaikhoan, 'NGUYEN DANG MINH KHOI');

  assert.throws(
    () =>
      validateKdlRegister({
        kdl_ten: 'KDL A',
        kdl_email: 'a@b.vn',
        mat_khau: 'Abcd1234',
        xa_ma: 'XA0101',
        dc_mota: 'Đường 1',
        dc_gps: '999,999',
      }),
    (e) => e.status === 422
  );

  const sanBank = validateSanBankAccount({
    nhg_ma: 'NHG000002',
    ttnt_stmdtdl_sotaikhoan: '0123456789',
    ttnt_stmdtdl_tentaikhoan: 'Sàn Du Lịch Việt',
    ttnt_stmdtdl_macdinh: true,
    ttnt_stmdtdl_webhook_secret: '',
  });
  assert.equal(sanBank.ttnt_stmdtdl_webhook_secret, null);
  assert.equal(sanBank.ttnt_stmdtdl_tentaikhoan, 'SAN DU LICH VIET');

  const kdlBank = validateKdlBankAccount({
    nhg_ma: 'NHG000001',
    ttnt_kdl_sotaikhoan: '11223344',
    ttnt_kdl_tenchutaikhoan: 'Khu Du Lịch Xanh',
    ttnt_kdl_macdinh: false,
    ttnt_kdl_webhook_secret: 'my_sepay_secret_key',
  });
  assert.equal(kdlBank.ttnt_kdl_webhook_secret, 'my_sepay_secret_key');
});

test('6. Quy tắc SePay: chặn bật tài khoản mặc định khi chưa lưu Webhook Secret (KDL & SAN)', async () => {
  const origFindBank = danhMucChungModel.findNganHangByMa;
  danhMucChungModel.findNganHangByMa = async () => ({ nhg_ma: 'NHG000001', nhg_bin: '970436' });
  try {
    await assert.rejects(
      () =>
        kdlBankService.createBankAccount('KDL000001', {
          nhg_ma: 'NHG000001',
          ttnt_kdl_sotaikhoan: '12345678',
          ttnt_kdl_tenchutaikhoan: 'KDL TEST',
          ttnt_kdl_macdinh: true,
          ttnt_kdl_webhook_secret: null,
        }),
      (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
    );

    await assert.rejects(
      () =>
        sanService.createBankAccount('SAN000001', {
          nhg_ma: 'NHG000001',
          ttnt_stmdtdl_sotaikhoan: '12345678',
          ttnt_stmdtdl_tentaikhoan: 'SAN TEST',
          ttnt_stmdtdl_macdinh: true,
          ttnt_stmdtdl_webhook_secret: null,
        }),
      (err) => err.status === 422 && err.code === 'VALIDATION_ERROR'
    );
  } finally {
    danhMucChungModel.findNganHangByMa = origFindBank;
  }
});

test('7. Express 5 HTTP & Phân quyền Role Guard (401 / 403 / 404 / 200)', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}/api`;
  try {
    // Health check
    const healthRes = await fetch(`${base}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.data.status, 'ok');

    // Chưa đăng nhập -> 401
    const unauthRes = await fetch(`${base}/kh/ho-so`);
    assert.equal(unauthRes.status, 401);

    // Token KH truy cập trái phép route KDL và SAN -> 403 FORBIDDEN
    const khToken = jwt.sign({ role: 'KH', kh_ma: 'KH000001' }, env.JWT_SECRET);
    const forbidKdl = await fetch(`${base}/kdl/ho-so`, {
      headers: { Authorization: `Bearer ${khToken}` },
    });
    assert.equal(forbidKdl.status, 403);

    const forbidSan = await fetch(`${base}/san/cau-hinh`, {
      headers: { Authorization: `Bearer ${khToken}` },
    });
    assert.equal(forbidSan.status, 403);

    // Route không tồn tại -> 404 chuẩn JSON
    const nfRes = await fetch(`${base}/khong-ton-tai`);
    assert.equal(nfRes.status, 404);
    const nfJson = await nfRes.json();
    assert.equal(nfJson.code, 'NOT_FOUND');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('8. Kiểm chứng Ranh giới Kiến trúc một chiều (BE & FE theo docs/08 §2.1)', () => {
  function walkFiles(dir) {
    if (!fs.existsSync(dir)) return [];
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walkFiles(full));
      else if (/\.(js|jsx)$/.test(entry.name)) out.push(full);
    }
    return out;
  }

  const beSrc = path.resolve(__dirname, '../src');
  const feSrc = path.resolve(__dirname, '../../frontend/src');

  // BE routes cấm import services/models/db
  for (const f of walkFiles(path.join(beSrc, 'routes'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/require\(['"].*services\//.test(c), `Route vi phạm import service: ${f}`);
    assert.ok(!/require\(['"].*models\//.test(c), `Route vi phạm import model: ${f}`);
    assert.ok(!/require\(['"].*config\/db/.test(c), `Route vi phạm import db: ${f}`);
  }

  // BE controllers cấm import models/db
  for (const f of walkFiles(path.join(beSrc, 'controllers'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/require\(['"].*models\//.test(c), `Controller vi phạm import model: ${f}`);
    assert.ok(!/require\(['"].*config\/db/.test(c), `Controller vi phạm import db: ${f}`);
  }

  // FE pages cấm import axiosClient hoặc services/* trực tiếp
  for (const f of walkFiles(path.join(feSrc, 'pages'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/axiosClient/.test(c), `Page vi phạm import axiosClient: ${f}`);
    assert.ok(!/from ['"].*services\//.test(c), `Page vi phạm import service trực tiếp: ${f}`);
  }

  // FE components cấm import axiosClient hoặc services/*
  for (const f of walkFiles(path.join(feSrc, 'components'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/axiosClient/.test(c), `Component vi phạm import axiosClient: ${f}`);
    assert.ok(!/from ['"].*services\//.test(c), `Component vi phạm import service: ${f}`);
  }

  // FE services cấm import react hoặc localStorage
  for (const f of walkFiles(path.join(feSrc, 'services'))) {
    const c = fs.readFileSync(f, 'utf8');
    assert.ok(!/from ['"]react['"]/.test(c), `FE Service vi phạm import react: ${f}`);
    assert.ok(!/localStorage/.test(c), `FE Service vi phạm dùng localStorage: ${f}`);
  }
});
