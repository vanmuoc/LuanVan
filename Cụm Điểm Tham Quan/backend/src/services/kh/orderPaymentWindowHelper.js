const paymentWindow = require('./paymentWindow');

const PAID_STATUSES = new Set(['DA_THANH_TOAN', 'HOAN_THANH']);
const PENDING = 'CHO_THANH_TOAN';

const EMPTY_WINDOW = {
  han_thanh_toan: null,
  het_an_han: null,
  so_giay_con_lai: 0,
  so_giay_an_han_con_lai: 0,
  qua_han: false,
  da_het_an_han: false,
};

/**
 * NC-04: mô tả cửa sổ thanh toán của một đơn để FE không phải tin đồng hồ máy khách.
 * Hạn suy ra từ hd_kdl_thoidiemlap + env; đã có KDL trả tiền thì dừng đếm ngược.
 */
function describePayment(order, latest, subOrders, trangThai) {
  const window = paymentWindow.windowOf(order.hd_kdl_thoidiemlap);
  const conChoThanhToan = subOrders.some(
    (sub) => (latest.get(sub.kdl_ma) || PENDING) === PENDING
  );
  const daTraMotPhan = subOrders.some((sub) => PAID_STATUSES.has(latest.get(sub.kdl_ma)));
  const trongHan = Boolean(window && !window.qua_han);
  const dangGiuCho = trangThai === PENDING && conChoThanhToan && !daTraMotPhan
    && Boolean(window && !window.da_het_an_han);
  const coTheThanhToan = trangThai === PENDING && conChoThanhToan && (daTraMotPhan || trongHan);
  return {
    ...(window
      ? {
        han_thanh_toan: window.han_thanh_toan,
        het_an_han: window.het_an_han,
        so_giay_con_lai: window.so_giay_con_lai,
        so_giay_an_han_con_lai: window.so_giay_an_han_con_lai,
        qua_han: window.qua_han,
        da_het_an_han: window.da_het_an_han,
      }
      : EMPTY_WINDOW),
    dang_giu_cho: dangGiuCho,
    da_tra_mot_phan: daTraMotPhan,
    co_the_thanh_toan: coTheThanhToan,
  };
}

module.exports = { describePayment };
