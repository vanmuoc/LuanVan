import { useCallback, useEffect, useRef, useState } from 'react';

const canAutoPlay = () => typeof window !== 'undefined'
  && Boolean(window.matchMedia)
  // Chỉ chạy trên thiết bị có chuột thật; bàn phím/chạm không tự đổi ảnh.
  && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Đổi ảnh mỗi `interval` ms khi rê chuột vào card; rời chuột thì dừng và về ảnh đầu. */
export function useHoverImageCycle(count, { delay = 250, interval = 2000 } = {}) {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [armed, setArmed] = useState(false);
  const startRef = useRef(null);
  const timerRef = useRef(null);

  const stop = useCallback(() => {
    clearTimeout(startRef.current);
    clearInterval(timerRef.current);
    startRef.current = null;
    timerRef.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const onMouseEnter = useCallback(() => {
    setHovered(true);
    setArmed(true);
    if (count <= 1 || !canAutoPlay()) return;
    stop();
    startRef.current = setTimeout(() => {
      timerRef.current = setInterval(() => setActive((index) => (index + 1) % count), interval);
    }, delay);
  }, [count, delay, interval, stop]);

  const onMouseLeave = useCallback(() => {
    setHovered(false);
    stop();
    setActive(0);
  }, [stop]);

  return {
    active: active % Math.max(count, 1),
    armed,
    hovered,
    handlers: { onMouseEnter, onMouseLeave },
  };
}
