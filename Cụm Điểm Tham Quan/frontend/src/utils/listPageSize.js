/** Số dòng mỗi lần tải cho các danh sách cuộn-tải (giữ 1 nơi để mọi trang dùng chung). */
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
