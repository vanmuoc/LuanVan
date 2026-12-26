const { throwIfErrors, optStr } = require('../common/rules');

/** Body hủy đơn: lý do (tùy chọn) + tài khoản nhận tiền hoàn (bắt buộc khi có tiền hoàn). */
function validateCancel(body = {}) {
  const errors = [];
  const ly_do = optStr(body.ly_do, 'ly_do', 'Lý do hủy đơn', 1000, errors);
  const nhg_ma = optStr(body.nhg_ma, 'nhg_ma', 'Ngân hàng nhận tiền', 50, errors);
  const ttnt_kh_sotaikhoan = optStr(body.ttnt_kh_sotaikhoan, 'ttnt_kh_sotaikhoan', 'Số tài khoản nhận tiền', 50, errors);
  throwIfErrors(errors);
  return { ly_do, nhg_ma, ttnt_kh_sotaikhoan };
}

module.exports = { validateCancel };
