import { useCallback, useEffect, useState } from 'react';
import { khOrderService } from '../services/kh/khOrderService';
import { toApiError } from '../config/http';
import { useHoldAutoCancel } from './useHoldAutoCancel';

const POLL_MS = 4000;
const TERMINAL = new Set(['DA_THANH_TOAN', 'HOAN_THANH', 'DA_HUY']);

/**
 * NC-04: đồng hồ giữ chỗ + polling trạng thái cho màn thanh toán VietQR.
 * Mọi mốc thời gian lấy từ server (`so_giay_con_lai`), FE chỉ đếm lùi giữa 2 lần poll
 * nên đổi đồng hồ máy khách không làm sai hạn thanh toán.
 */
export function useKhPayment(hdToken) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [base, setBase] = useState({ at: Date.now(), seconds: 0, grace: 0 });

  const apply = useCallback((data) => {
    setDetail(data);
    setBase({
      at: Date.now(),
      seconds: Number(data.so_giay_con_lai) || 0,
      grace: Number(data.so_giay_an_han_con_lai) || 0,
    });
  }, []);

  const load = useCallback(async () => {
    if (!hdToken) return null;
    try {
      const data = await khOrderService.detail(hdToken);
      apply(data);
      setError(null);
      return data;
    } catch (err) {
      setError(toApiError(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, [hdToken, apply]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const trangThai = detail?.trang_thai || null;
  const terminal = TERMINAL.has(trangThai);
  const daTraMotPhan = Boolean(detail?.da_tra_mot_phan);
  const conLai = Math.max(0, base.seconds - Math.floor((now - base.at) / 1000));
  const anHanConLai = Math.max(0, base.grace - Math.floor((now - base.at) / 1000));
  const hetGiuCho = trangThai === 'CHO_THANH_TOAN' && !daTraMotPhan && conLai === 0;
  const canHuyTuDong = hetGiuCho && anHanConLai === 0;
  const { cancelState, cancelNow } = useHoldAutoCancel({ hdToken, canHuyTuDong, reload: load });

  // Poll trạng thái khi đơn còn đang chờ (dừng khi đã thanh toán/hủy).
  useEffect(() => {
    if (!hdToken || terminal) return undefined;
    const timer = setInterval(() => {
      load();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [hdToken, terminal, load]);

  // Quay lại tab: đồng bộ ngay thay vì chờ nhịp poll tiếp theo.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  /** Dev: giả lập SePay bắn webhook cho đúng phần đơn, rồi tải lại trạng thái mới nhất. */
  const simulate = useCallback(async (sub) => {
    const result = await khOrderService.devSimulateSePay({
      hd_token: detail?.hd_token,
      kdl_slug: sub.kdl_slug,
    });
    await load();
    return result;
  }, [detail, load]);

  let phase = 'cho_thanh_toan';
  if (loading && !detail) phase = 'dang_tai';
  else if (error && !detail) phase = 'loi';
  else if (trangThai === 'DA_THANH_TOAN' || trangThai === 'HOAN_THANH') phase = 'thanh_cong';
  else if (trangThai === 'DA_HUY') phase = 'da_huy';
  else if (daTraMotPhan) phase = 'mot_phan';
  else if (conLai === 0 && anHanConLai > 0) phase = 'dang_xac_nhan';
  else if (conLai === 0) phase = 'da_het_han';

  return {
    detail,
    loading,
    error,
    phase,
    conLai,
    anHanConLai,
    cancelState,
    reload: load,
    cancelNow,
    simulate,
  };
}
