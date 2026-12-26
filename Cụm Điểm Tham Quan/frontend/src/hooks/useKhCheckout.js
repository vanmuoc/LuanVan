import { useCallback, useState } from 'react';
import { khOrderService } from '../services/kh/khOrderService';
import { toApiError } from '../config/http';
import { buildCheckoutPayload } from '../utils/voucherOption';

const EMPTY_SELECTION = { san: '', kdl: {} };

/**
 * Xem trước ưu đãi & đặt đơn: server luôn là nguồn tính tiền duy nhất,
 * FE chỉ giữ lựa chọn voucher (khóa nghiệp vụ), gửi lên và hiển thị bảng tính trả về.
 */
export function useKhCheckout({ onSuccess } = {}) {
  const [open, setOpen] = useState(false);
  const [ltToken, setLtToken] = useState(null);
  const [selection, setSelection] = useState(EMPTY_SELECTION);
  const [ghichu, setGhichu] = useState('');
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (token, nextSelection, note, source) => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setPreview(await khOrderService.preview(buildCheckoutPayload(token, nextSelection, source, note)));
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const openPreview = useCallback(
    (token) => {
      setOpen(true);
      setLtToken(token);
      setSelection(EMPTY_SELECTION);
      setGhichu('');
      setResult(null);
      setPreview(null);
      load(token, EMPTY_SELECTION, '', null);
    },
    [load]
  );

  const close = useCallback(() => {
    if (!busy) setOpen(false);
  }, [busy]);

  const pick = useCallback(
    (next) => {
      setSelection(next);
      load(ltToken, next, ghichu, preview);
    },
    [ltToken, ghichu, preview, load]
  );

  const chooseSan = useCallback((key) => pick({ ...selection, san: key }), [pick, selection]);

  const chooseKdl = useCallback(
    (index, key) => pick({ ...selection, kdl: { ...selection.kdl, [index]: key } }),
    [pick, selection]
  );

  const confirm = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const data = await khOrderService.checkout(buildCheckoutPayload(ltToken, selection, preview, ghichu));
      setResult(data);
      setOpen(false);
      if (onSuccess) onSuccess(data);
      return data;
    } catch (err) {
      setError(toApiError(err));
      return null;
    } finally {
      setBusy(false);
    }
  }, [ltToken, selection, preview, ghichu, onSuccess]);

  return {
    open,
    preview,
    result,
    selection,
    ghichu,
    loading,
    busy,
    error,
    openPreview,
    close,
    chooseSan,
    chooseKdl,
    setGhichu,
    confirm,
    clearResult: () => setResult(null),
  };
}
