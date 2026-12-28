const BACKEND_ORIGIN = (import.meta.env.VITE_BACKEND_ORIGIN || 'http://localhost:8080').replace(/\/+$/, '');

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) return url;
  return `${BACKEND_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function isMediaPath(value) {
  if (!value || typeof value !== 'string') return false;
  return /^(https?:\/\/|blob:|\/uploads\/|\/)/i.test(value.trim());
}

/** Tách tên file thân thiện từ đường dẫn `/uploads/<dir>/<uuid8>__<ten>.<ext>`. */
export function getUploadFileName(url) {
  if (!url || typeof url !== 'string') return '';
  const clean = url.split('?')[0].split('#')[0];
  const base = clean.slice(clean.lastIndexOf('/') + 1);
  const sepIdx = base.indexOf('__');
  return decodeURIComponent(sepIdx > 0 ? base.slice(sepIdx + 2) : base);
}

export function formatCurrencyVND(amountStr) {
  const num = Number(amountStr ?? 0);
  if (!Number.isFinite(num)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);
}

/** mm:ss cho đồng hồ đếm ngược giữ chỗ thanh toán. */
export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function formatDateTimeVN(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
  }).formatToParts(d);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.hour}:${map.minute}:${map.second} ${map.day}/${map.month}/${map.year}`;
}

// Hiển thị DATE ('YYYY-MM-DD') nguyên bản không dùng toISOString() tránh lệch ngày
export function formatDateVN(dateStr) {
  if (!dateStr) return '—';
  const clean = String(dateStr).slice(0, 10);
  const m = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return clean;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/** 'dd/mm/yyyy' theo giờ Việt Nam từ ISO/TIMESTAMPTZ (dùng cho nhãn mốc phí sắp áp dụng). */export function formatShortDateVN(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '—';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(d);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.day}/${map.month}/${map.year}`;
}

/** ISO (UTC) → giá trị `datetime-local` theo giờ Việt Nam (`YYYY-MM-DDTHH:mm`). */
export function toLocalInputVN(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const text = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  return text.replace(' ', 'T');
}

export function buildVietQrUrl({ bin, accountNo, accountName, amount, addInfo }) {
  if (!bin || !accountNo) return '';
  const params = new URLSearchParams();
  if (accountName) params.set('accountName', accountName);
  if (amount) params.set('amount', String(Math.round(Number(amount))));
  if (addInfo) params.set('addInfo', addInfo);
  const qs = params.toString();
  return `https://img.vietqr.io/image/${encodeURIComponent(bin)}-${encodeURIComponent(accountNo)}-compact2.png${
    qs ? `?${qs}` : ''
  }`;
}
