import { useCallback, useState } from 'react';

// `v2`: đổi mặc định sang Bảng và bỏ qua lựa chọn "Thẻ" đã lưu từ bản thử trước.
const PREFIX = 'cdtq:view:v2:';

/**
 * Ghi nhớ chế độ xem (bảng / thẻ) của từng danh mục trong `localStorage`.
 * Mặc định là "table" — người dùng chỉ chuyển sang thẻ khi thực sự muốn.
 */
export function useViewMode(key, fallback = 'table') {
  const storageKey = `${PREFIX}${key}`;
  const [mode, setMode] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved === 'table' || saved === 'card' ? saved : fallback;
    } catch {
      return fallback;
    }
  });

  const choose = useCallback(
    (next) => {
      setMode(next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // Trình duyệt chặn localStorage → chỉ đổi trong phiên hiện tại.
      }
    },
    [storageKey]
  );

  return [mode, choose];
}
