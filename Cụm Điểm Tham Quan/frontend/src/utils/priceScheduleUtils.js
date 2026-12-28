/**
 * Bộ hàm tính toán Lịch giá & Tồn vé theo Khung giờ (Mẫu 2) dùng BigInt chính xác tuyệt đối (0 sai số float).
 */
const WEEKDAYS_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function todayVnStr(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now);
}

function nowVnMinutes(now = new Date()) {
  const text = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now);
  const [h, m] = text.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Trả về giờ đến gợi ý (HH:mm) nếu ô vé có thể chọn nhanh (còn tồn, có giá, thời điểm hợp lệ),
 * ngược lại trả về null. Ô của ngày hôm nay phải còn thời gian hợp lệ sau hiện tại trong ca.
 */
export function resolveQuickPickTime(cell, now = new Date()) {
  if (!cell?.breakdown?.hasPrice || !cell.stock) return null;
  if (Number(cell.stock.ton ?? 0) <= 0) return null;
  const dateIso = cell.date?.iso || '';
  const today = todayVnStr(now);
  if (!dateIso || dateIso < today) return null;

  const parseHM = (raw) => {
    const [h, m] = String(raw || '').split(':').map(Number);
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
  };
  const start = parseHM(cell.kg?.batdau);
  const end = parseHM(cell.kg?.ketthuc);
  if (start === null || end === null || end <= start) return null;

  const fmt = (mins) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  if (dateIso > today) return fmt(start);

  const nowMin = nowVnMinutes(now);
  if (nowMin >= end) return null;
  if (nowMin < start) return fmt(start);
  const nextSlot = Math.ceil((nowMin + 1) / 5) * 5;
  return fmt(nextSlot <= end ? nextSlot : end);
}

export function addDaysISO(dateStr, days) {
  const [y, m, d] = String(dateStr).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function buildScheduleDates(startIso, count = 14) {
  const today = todayVnStr();
  const start = startIso || today;
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const iso = addDaysISO(start, i);
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const isToday = iso === today;
    out.push({
      iso,
      dmy: `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`,
      weekday: isToday ? 'Hôm nay' : WEEKDAYS_VI[dt.getUTCDay()],
      isToday,
    });
  }
  return out;
}

export function formatShiftRange(batdau, ketthuc) {
  return `${String(batdau || '').slice(0, 5)} - ${String(ketthuc || '').slice(0, 5)}`;
}

export function calcShiftDurationLabel(batdau, ketthuc) {
  const toMin = (t) => {
    const [h, m] = String(t || '00:00').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const diff = toMin(ketthuc) - toMin(batdau);
  if (diff <= 0) return '';
  const hours = diff / 60;
  const text = Number.isInteger(hours) ? String(hours) : hours.toFixed(1).replace(/\.0$/, '');
  return `${text}T`;
}

function toCentsBigInt(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === '') return null;
  const clean = String(raw).trim();
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  const [whole, frac = ''] = clean.split('.');
  const centsPart = (frac + '00').slice(0, 2);
  return BigInt(whole) * 100n + BigInt(centsPart);
}

function toPctBpsBigInt(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === '') return 0n;
  const clean = String(raw).trim();
  if (!/^\d+(\.\d+)?$/.test(clean)) return 0n;
  const [whole, frac = ''] = clean.split('.');
  const bpsPart = (frac + '00').slice(0, 2);
  return BigInt(whole) * 100n + BigInt(bpsPart);
}

function formatCentsVi(cents, withSuffix = true) {
  if (cents === null || cents === undefined) return '—';
  const vnd = (cents + 50n) / 100n;
  const formatted = Number(vnd).toLocaleString('vi-VN');
  return withSuffix ? `${formatted} đ` : formatted;
}

export function formatPillPrice(raw) {
  const cents = toCentsBigInt(raw);
  if (cents === null) return '';
  return formatCentsVi(cents, false);
}

/**
 * Mô hình Markup (đã chốt): giá đầu vào là Giá KDL thực nhận (net).
 * Phí sàn = round_half_up_1đ(net × feePct / 100); Giá khách trả = net + Phí sàn.
 */
export function calcCommissionBreakdown(netRaw, feePctRaw) {
  const kdlNhanCents = toCentsBigInt(netRaw);
  const feeBps = toPctBpsBigInt(feePctRaw);
  const feePctText = feePctRaw === null || feePctRaw === undefined ? '0' : Number(feePctRaw).toFixed(2).replace(/\.00$/, '');
  if (kdlNhanCents === null) {
    return { hasPrice: false, feePctText, khachTra: '—', phiSan: '0 đ', kdlNhan: '—', khachTraRaw: null };
  }
  const feeVnd = (kdlNhanCents * feeBps + 500000n) / 1000000n;
  const phiSanCents = feeVnd * 100n;
  const khachTraCents = kdlNhanCents + phiSanCents;
  return {
    hasPrice: true,
    feePctText,
    khachTra: formatCentsVi(khachTraCents, true),
    phiSan: formatCentsVi(phiSanCents, true),
    kdlNhan: formatCentsVi(kdlNhanCents, true),
    pillText: formatCentsVi(khachTraCents, false),
    khachTraRaw: String(Number(khachTraCents / 100n)),
  };
}

export function buildProductSchedule({ dates, shifts, dtvMa, bangGia = [], tonList = [], feePct = 0 }) {
  const priceMap = new Map();
  for (const g of bangGia) {
    const val = g.gdvkdl_gia ?? g.gtq_gia ?? g.gia;
    if (val !== undefined && val !== null) {
      priceMap.set(`${g.dtv_ma}|${g.kgpvkdl_ma}`, String(val));
    }
  }

  const stockMap = new Map();
  for (const t of tonList) {
    const ngay = String(t.dvkdlton_ngay ?? t.dtqton_ngay ?? t.ngay ?? '').slice(0, 10);
    const ton = Number(t.dvkdlton_soluongton ?? t.dtqton_soluongton ?? t.soluongton ?? 0);
    const max = Number(t.dvkdlton_sovetoidatrongngay ?? t.dtqton_sovetoida ?? t.sovetoida ?? 0);
    if (ngay) {
      stockMap.set(`${t.dtv_ma}|${t.kgpvkdl_ma}|${ngay}`, { ton, max });
    }
  }

  const todayIso = todayVnStr();
  let openShiftsToday = 0;
  let pricedShifts = 0;

  for (const kg of shifts) {
    const kgId = kg.kgpvkdl_ma || kg.ma;
    const hasP = priceMap.has(`${dtvMa}|${kgId}`);
    if (hasP) pricedShifts += 1;
    const stToday = stockMap.get(`${dtvMa}|${kgId}|${todayIso}`);
    if (hasP && stToday && stToday.ton > 0) openShiftsToday += 1;
  }

  const rows = dates.map((d, rowIdx) => {
    const cells = shifts.map((kg) => {
      const kgId = kg.kgpvkdl_ma || kg.ma;
      const rawPrice = priceMap.get(`${dtvMa}|${kgId}`) ?? null;
      const stock = stockMap.get(`${dtvMa}|${kgId}|${d.iso}`) ?? null;
      const breakdown = calcCommissionBreakdown(rawPrice, feePct);
      let state = 'empty';
      if (breakdown.hasPrice) {
        if (!stock) state = 'price_only';
        else if (stock.ton <= 0 || stock.ton <= Math.max(2, Math.floor(stock.max * 0.2))) state = 'low_or_full';
        else state = 'open';
      }
      return {
        key: `${d.iso}_${kgId}`,
        date: d,
        kg,
        kgId,
        rawPrice,
        stock,
        breakdown,
        state,
        tooltipBelow: rowIdx < 2,
      };
    });
    return { date: d, cells };
  });

  return {
    rows,
    summary: {
      totalShifts: shifts.length,
      pricedShifts,
      openShiftsToday,
    },
  };
}
