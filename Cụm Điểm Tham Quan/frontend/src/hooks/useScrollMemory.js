import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const KEY = 'ocph:scroll-memory';

function readMap() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || '{}') || {};
  } catch (_) {
    return {};
  }
}

function writeMap(map) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(map));
  } catch (_) {
    // Trình duyệt chặn storage thì bỏ qua, chỉ mất tiện ích nhớ vị trí cuộn.
  }
}

/** Nhớ vị trí cuộn theo URL trong phiên; chỉ khôi phục khi quay lại bằng Back/Forward. */
export function useScrollMemory(ready) {
  const location = useLocation();
  const navType = useNavigationType();
  const key = location.pathname + location.search;
  const restored = useRef(false);

  useEffect(() => {
    restored.current = false;
  }, [key]);

  useEffect(() => {
    const save = () => {
      const y = window.scrollY;
      if (y > 0) writeMap({ ...readMap(), [key]: Math.round(y) });
    };
    window.addEventListener('pagehide', save);
    return () => {
      save();
      window.removeEventListener('pagehide', save);
    };
  }, [key]);

  useEffect(() => {
    if (!ready || restored.current || navType !== 'POP') return;
    restored.current = true;
    const y = readMap()[key];
    if (!y) return undefined;
    const id = requestAnimationFrame(() => window.scrollTo({ top: y, left: 0, behavior: 'auto' }));
    return () => cancelAnimationFrame(id);
  }, [ready, key, navType]);
}
