import { useCallback, useEffect, useRef, useState } from 'react';
import { khOrderService } from '../services/kh/khOrderService';
import { toApiError } from '../config/http';

const EMPTY_META = { page: 1, pageSize: 20, total: 0, totalPages: 0 };

/** Danh sách đơn hàng của khách + chi tiết một đơn (vé, mã đối soát, tài khoản nhận tiền). */
export function useKhOrders() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const detailTokenRef = useRef(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const data = await khOrderService.list({ page, pageSize: 10, trangthai: status || undefined });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setMeta(data?.meta || EMPTY_META);
      setError(null);
    } catch (err) {
      setItems([]);
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    reload();
  }, [reload]);

  const changeStatus = useCallback((value) => {
    setStatus(value);
    setPage(1);
  }, []);

  const select = useCallback(async (hdToken) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      setDetail(await khOrderService.detail(hdToken));
      detailTokenRef.current = hdToken;
    } catch (err) {
      setDetail(null);
      setDetailError(toApiError(err));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // Nạp lại chi tiết đơn đang mở mà không làm nhấp nháy cả trang (dùng cho polling 4 giây).
  const refreshDetail = useCallback(async () => {
    const hdToken = detailTokenRef.current;
    if (!hdToken) return null;
    try {
      const data = await khOrderService.detail(hdToken);
      setDetail(data);
      return data;
    } catch (err) {
      setDetailError(toApiError(err));
      return null;
    }
  }, []);

  const simulateSePay = useCallback(async (hdToken, kdlSlug) => {
    const result = await khOrderService.devSimulateSePay({ hd_token: hdToken, kdl_slug: kdlSlug });
    await refreshDetail();
    return result;
  }, [refreshDetail]);

  const cancelPreview = useCallback((hdToken) => khOrderService.cancelPreview(hdToken), []);

  // Hủy xong trả kết quả ngay cho modal, rồi nạp lại danh sách + chi tiết ở nền.
  // Không dùng `select` (bật `detailLoading`) vì trang sẽ unmount modal và mất màn hình
  // "Đơn hàng đã hủy"; `refreshDetail` cập nhật chi tiết mà không nháy trang.
  const cancel = useCallback(async (hdToken, payload) => {
    const result = await khOrderService.cancel(hdToken, payload);
    reload();
    refreshDetail();
    return result;
  }, [reload, refreshDetail]);

  const closeDetail = useCallback(() => {
    setDetail(null);
    setDetailError(null);
    detailTokenRef.current = null;
  }, []);

  return {
    status,
    page,
    items,
    meta,
    loading,
    error,
    detail,
    detailLoading,
    detailError,
    reload,
    changeStatus,
    setPage,
    select,
    refreshDetail,
    simulateSePay,
    cancelPreview,
    cancel,
    closeDetail,
  };
}
