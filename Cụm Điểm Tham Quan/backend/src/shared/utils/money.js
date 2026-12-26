// Tính toán tiền tệ chính xác tuyệt đối trên đơn vị xu nguyên (BigInt), cấm dùng float
function toCents(amount) {
  if (typeof amount === 'bigint') return amount;
  const raw = String(amount ?? '0').trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(raw)) {
    throw new Error(`Invalid decimal money string: ${raw}`);
  }
  const negative = raw.startsWith('-');
  const unsigned = negative ? raw.slice(1) : raw;
  const [whole, frac = ''] = unsigned.split('.');
  const cents = BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
  return negative ? -cents : cents;
}

function fromCents(cents) {
  const val = BigInt(cents);
  const negative = val < 0n;
  const abs = negative ? -val : val;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return `${negative ? '-' : ''}${whole.toString()}.${frac}`;
}

function multiplyPercent(amount, percent) {
  const cents = toCents(amount);
  const pctBasis = toCents(percent); // 10.50% -> 1050
  // Làm tròn half-up: (cents * pctBasis + 5000) / 10000
  return (cents * pctBasis + 5000n) / 10000n;
}

function maxZero(cents) {
  const v = BigInt(cents);
  return v > 0n ? v : 0n;
}

/**
 * Mô hình Markup (đã chốt): giá KDL nhập là giá KDL thực nhận (net).
 * Phí sàn = round_half_up_1đ(net * feePercent / 100); giá khách thấy = net + phí sàn.
 */
function calcMarkupPrice(netAmount, feePercent = '0') {
  const netCents = toCents(netAmount);
  const feeStr = feePercent === null || feePercent === undefined || String(feePercent).trim() === ''
    ? '0'
    : String(feePercent).trim();
  const pctBasis = toCents(feeStr);
  const feeVnd = (netCents * pctBasis + 500000n) / 1000000n;
  const feeCents = feeVnd * 100n;
  const customerCents = netCents + feeCents;
  return {
    netCents,
    feeCents,
    customerCents,
    gia_kdl_nhan: fromCents(netCents),
    phi_san: fromCents(feeCents),
    gia_khach: fromCents(customerCents),
  };
}

module.exports = { toCents, fromCents, multiplyPercent, maxZero, calcMarkupPrice };
