const { throwIfErrors, reqStr, optStr } = require('./rules');

function parseTokenList(raw, field, label, errors) {
  const source = typeof raw === 'string' ? [raw] : raw;
  if (!Array.isArray(source) || !source.length) {
    errors.push({ field, message: `${label} không được để trống` });
    return [];
  }
  const list = [...new Set(source.map((item) => String(item ?? '').trim()).filter(Boolean))];
  if (!list.length) {
    errors.push({ field, message: `${label} không được để trống` });
    return [];
  }
  if (list.length > 100) {
    errors.push({ field, message: `${label} tối đa 100 phần đơn mỗi lần` });
  }
  if (list.some((item) => item.length > 500)) {
    errors.push({ field, message: `${label} không hợp lệ` });
  }
  return list;
}

/** KDL tạo phiếu tất toán phí sàn từ danh sách phần đơn đã chọn. */
function validateCreateFeeTicket(body = {}) {
  const errors = [];
  const hd_tokens = parseTokenList(body.hd_tokens, 'hd_tokens', 'Phần đơn cần tất toán', errors);
  const ghi_chu = optStr(body.ghi_chu, 'ghi_chu', 'Ghi chú', 1000, errors);
  throwIfErrors(errors);
  return { hd_tokens, ghi_chu };
}

/** Admin Sàn tạo phiếu trợ giá giảm giá Sàn cho 1 KDL từ danh sách phần đơn đã chọn. */
function validateCreateSubsidy(body = {}) {
  const errors = [];
  const kdl_token = reqStr(body.kdl_token, 'kdl_token', 'Khu du lịch', 500, errors);
  const hd_tokens = parseTokenList(body.hd_tokens, 'hd_tokens', 'Phần đơn cần trả trợ giá', errors);
  const ghi_chu = optStr(body.ghi_chu, 'ghi_chu', 'Ghi chú', 1000, errors);
  throwIfErrors(errors);
  return { kdl_token, hd_tokens, ghi_chu };
}

module.exports = { validateCreateFeeTicket, validateCreateSubsidy };
