import { useCallback, useEffect, useRef, useState } from 'react';
import { khOrderService } from '../services/kh/khOrderService';

/**
 * NC-04: quá hạn + hết ân hạn thì gọi server hủy giữ chỗ; chưa hủy được (vừa có tiền vào)
 * thì thử lại 5 giây/lần. Không dùng heartbeat: server tự quét đơn hết hạn.
 */
export function useHoldAutoCancel({ hdToken, canHuyTuDong, reload }) {
  const [cancelState, setCancelState] = useState({ running: false, done: false, result: null });
  const lock = useRef(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!canHuyTuDong || lock.current) return;
    lock.current = true;
    setCancelState((state) => ({ ...state, running: true }));
    (async () => {
      try {
        const result = await khOrderService.cancelHold(hdToken);
        setCancelState({ running: false, done: true, result });
        const fresh = await reload();
        if (result?.da_huy === false && fresh?.trang_thai === 'CHO_THANH_TOAN' && !fresh?.da_tra_mot_phan) {
          setTimeout(() => {
            lock.current = false;
            setRetry((value) => value + 1);
          }, 5000);
        }
      } catch (_) {
        setCancelState({ running: false, done: false, result: null });
        lock.current = false;
        setTimeout(() => setRetry((value) => value + 1), 5000);
      }
    })();
  }, [canHuyTuDong, hdToken, reload, retry]);

  /** Khách chủ động bấm "Đóng và hủy đơn" (không cần chờ hết hạn). */
  const cancelNow = useCallback(async () => {
    setCancelState((state) => ({ ...state, running: true }));
    try {
      const result = await khOrderService.cancelHold(hdToken);
      setCancelState({ running: false, done: true, result });
      await reload();
      return result;
    } catch (err) {
      setCancelState((state) => ({ ...state, running: false }));
      throw err;
    }
  }, [hdToken, reload]);

  return { cancelState, cancelNow };
}
