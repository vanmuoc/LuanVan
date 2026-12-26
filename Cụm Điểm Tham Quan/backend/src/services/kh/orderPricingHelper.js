const { toCents, multiplyPercent, maxZero } = require('../../shared/utils/money');

// Hàm thuần tuý: chỉ nhận dữ liệu đã quy đổi sang xu (BigInt) để unit test 100% không cần DB.
function minBig(a, b) {
  return a < b ? a : b;
}

function groupByKdl(items) {
  const map = new Map();
  for (const item of items) {
    if (!map.has(item.kdl_ma)) {
      map.set(item.kdl_ma, {
        kdl_ma: item.kdl_ma,
        kdl_ten: item.kdl_ten,
        items: [],
        tongDv: 0n,
        tongDtq: 0n,
        chieckhauDv: 0n,
        chieckhauDtq: 0n,
        gi: 0n,
        giamKdl: 0n,
        giamSan: 0n,
        thanhToan: 0n,
        kdlThucNhan: 0n,
      });
    }
    const sub = map.get(item.kdl_ma);
    sub.items.push(item);
    if (item.loai === 'dich-vu') {
      sub.tongDv += item.thanhtienCents;
      sub.chieckhauDv += item.chieckhauCents;
    } else {
      sub.tongDtq += item.thanhtienCents;
      sub.chieckhauDtq += item.chieckhauCents;
    }
  }
  // Sắp xếp tăng dần theo kdl_ma để phân bổ giảm Sàn luôn tất định (không lệch 1 xu).
  return [...map.values()].sort((a, b) => String(a.kdl_ma).localeCompare(String(b.kdl_ma)));
}

function kdlDiscount(sub, voucher) {
  if (!voucher) return 0n;
  const gi = sub.tongDv + sub.tongDtq;
  let giam = multiplyPercent(gi, voucher.phantram);
  if (voucher.max !== null && voucher.max !== undefined && String(voucher.max).trim() !== '') {
    giam = minBig(giam, toCents(voucher.max));
  }
  return maxZero(minBig(gi, giam));
}

/**
 * Tính tiền toàn đơn theo docs/03 §3 và playbook 4B:
 * G_i = tongtiendichvu_i + tongtiendiemthamquan_i
 * giam_kdl_i = MIN(G_i, %KDL * G_i, giảm tối đa/lần ?? G_i)
 * Giảm Sàn được phân bổ lần lượt; KDL cuối nhận phần còn lại để không lệch 1 xu.
 */
function computeOrder(items, options = {}) {
  const subs = groupByKdl(items);
  const kdlVouchers = options.kdlVouchers || {};
  for (const sub of subs) {
    sub.gi = sub.tongDv + sub.tongDtq;
    sub.giamKdl = kdlDiscount(sub, kdlVouchers[sub.kdl_ma]);
  }
  const gTotal = subs.reduce((sum, sub) => sum + sub.gi, 0n);

  if (options.sanPercent === null || options.sanPercent === undefined || String(options.sanPercent).trim() === '') {
    for (const sub of subs) sub.giamSan = 0n;
  } else {
    let remaining = multiplyPercent(gTotal, options.sanPercent);
    subs.forEach((sub, index) => {
      const room = maxZero(sub.gi - sub.giamKdl);
      const alloc = index === subs.length - 1
        ? minBig(room, maxZero(remaining))
        : minBig(room, multiplyPercent(sub.gi, options.sanPercent));
      sub.giamSan = maxZero(alloc);
      remaining -= sub.giamSan;
    });
  }

  for (const sub of subs) {
    sub.thanhToan = maxZero(sub.gi - sub.giamKdl - sub.giamSan);
    // Sàn chịu chi phí Voucher Sàn nên KDL thực nhận chỉ trừ giảm KDL & chiết khấu sàn.
    sub.kdlThucNhan = maxZero(sub.gi - sub.giamKdl - sub.chieckhauDv - sub.chieckhauDtq);
  }

  const totals = subs.reduce(
    (acc, sub) => ({
      tongDv: acc.tongDv + sub.tongDv,
      tongDtq: acc.tongDtq + sub.tongDtq,
      chieckhauDv: acc.chieckhauDv + sub.chieckhauDv,
      chieckhauDtq: acc.chieckhauDtq + sub.chieckhauDtq,
      giamKdl: acc.giamKdl + sub.giamKdl,
      giamSan: acc.giamSan + sub.giamSan,
      thanhToan: acc.thanhToan + sub.thanhToan,
    }),
    { tongDv: 0n, tongDtq: 0n, chieckhauDv: 0n, chieckhauDtq: 0n, giamKdl: 0n, giamSan: 0n, thanhToan: 0n }
  );
  totals.gi = gTotal;
  return { suborders: subs, totals, gTotal };
}

module.exports = { computeOrder, groupByKdl };
