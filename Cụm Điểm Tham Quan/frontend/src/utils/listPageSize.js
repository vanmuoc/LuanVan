/** Số dòng mỗi trang dùng chung cho toàn hệ thống (ghi nhớ qua localStorage). */
export const PAGE_SIZES = [12, 24, 48];
const SIZE_KEY = 'ocph:page-size';

export function readStoredPageSize(fallback = PAGE_SIZES[0]) {
  try {
    const value = Number(window.localStorage.getItem(SIZE_KEY));
    if (PAGE_SIZES.includes(value)) return value;
  } catch (_) {
    // localStorage có thể bị chặn (chế độ riêng tư) — dùng mặc định.
  }
  return fallback;
}

export function storePageSize(size) {
  try {
    window.localStorage.setItem(SIZE_KEY, String(size));
  } catch (_) {
    // bỏ qua khi không ghi được localStorage
  }
}

/** Tạo dãy nút số trang rút gọn: [1, 'gap-...', p-1, p, p+1, 'gap-...', totalPages]. */
export function buildPageTokens(current, totalPages) {
  const total = Math.max(1, Number(totalPages) || 1);
  const cur = Math.min(Math.max(Number(current) || 1, 1), total);
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, cur - 1, cur, cur + 1].filter((p) => p >= 1 && p <= total));
  if (cur <= 3) [2, 3, 4].forEach((p) => set.add(p));
  if (cur >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => set.add(p));
  const sorted = [...set].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, idx) => {
    if (idx > 0 && p - sorted[idx - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
}
