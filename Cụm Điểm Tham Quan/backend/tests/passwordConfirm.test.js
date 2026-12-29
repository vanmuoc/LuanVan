process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateKhRegister,
  validateKhChangePassword,
} = require('../src/validators/kh/khAuthValidator');
const {
  validateKdlRegister,
  validateKdlChangePassword,
} = require('../src/validators/kdl/kdlAuthValidator');
const { validateSanChangePassword } = require('../src/validators/san/sanAuthValidator');

test('PWD.1 Đăng ký KH & KDL: chặn 422 khi xác nhận mật khẩu không khớp, cho phép khi khớp', () => {
  assert.throws(
    () =>
      validateKhRegister({
        kh_ten: 'Nguyễn Văn A',
        kh_sdt: '0912345678',
        mat_khau: 'Abcd1234',
        xac_nhan_mat_khau: 'Abcd12345',
      }),
    (err) => err.status === 422 && err.errors.some((x) => x.field === 'xac_nhan_mat_khau')
  );

  const okKh = validateKhRegister({
    kh_ten: 'Nguyễn Văn A',
    kh_sdt: '0912345678',
    mat_khau: 'Abcd1234',
    xac_nhan_mat_khau: 'Abcd1234',
  });
  assert.equal(okKh.mat_khau, 'Abcd1234');
  assert.ok(!('xac_nhan_mat_khau' in okKh));

  assert.throws(
    () =>
      validateKdlRegister({
        kdl_ten: 'KDL Sinh Thái',
        kdl_email: 'kdl@dulich.vn',
        mat_khau: 'Abcd1234',
        xac_nhan_mat_khau: '',
        xa_ma: 'XA0001',
        dc_mota: '123 Đường Biển',
        dc_gps: 'https://www.google.com/maps?q=10.0452,105.7469',
      }),
    (err) => err.status === 422 && err.errors.some((x) => x.field === 'xac_nhan_mat_khau')
  );

  const okKdl = validateKdlRegister({
    kdl_ten: 'KDL Sinh Thái',
    kdl_email: 'kdl@dulich.vn',
    mat_khau: 'Abcd1234',
    xac_nhan_mat_khau: 'Abcd1234',
    xa_ma: 'XA0001',
    dc_mota: '123 Đường Biển',
    dc_gps: 'https://www.google.com/maps?q=10.0452,105.7469',
  });
  assert.equal(okKdl.mat_khau, 'Abcd1234');
  assert.ok(!('xac_nhan_mat_khau' in okKdl));
});

test('PWD.2 Đổi mật khẩu 3 vai trò (KH, KDL, SAN): chặn 422 khi xác nhận mật khẩu mới lệch', () => {
  for (const fn of [validateKhChangePassword, validateKdlChangePassword, validateSanChangePassword]) {
    assert.throws(
      () =>
        fn({
          mat_khau_cu: 'OldPass123',
          mat_khau_moi: 'NewPass123',
          xac_nhan_mat_khau: 'WrongPass123',
        }),
      (err) => err.status === 422 && err.errors.some((x) => x.field === 'xac_nhan_mat_khau')
    );

    const ok = fn({
      mat_khau_cu: 'OldPass123',
      mat_khau_moi: 'NewPass123',
      xac_nhan_mat_khau: 'NewPass123',
    });
    assert.deepEqual(ok, { mat_khau_cu: 'OldPass123', mat_khau_moi: 'NewPass123' });
  }
});
