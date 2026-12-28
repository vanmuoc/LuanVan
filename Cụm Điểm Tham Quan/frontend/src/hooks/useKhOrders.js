import { useCallback, useRef, useState } from 'react';
import { khOrderService } from '../services/kh/khOrderService';
import { useInfiniteList } from './useInfiniteList';
import { toApiError } from '../config/http';

/** Danh sách đơn hàng (cuộn tải) + chi tiết một đơn (vé, mã đối soát, tài khoản nhận tiền). */
export function useKhOrders() {
  const [status, setStatus] = useState('');
  const loader = useCallback(({ page, pageSize }) => khOrderService.list({
    page, pageSize, trangthai: status || undefined,
  }), [status]);
  const list = useInfiniteList(loader);

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const detailTokenRef = useRef(null);

  const reload = list.reload;

  const changeStatus = useCallback((value) => {
    setStatus(value);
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

  // Hủy xong trả kết quả ngay cho modal, rồi nạp lại danh sách (về trang 1) + chi tiết ở nền.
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
    changeStatus,
    items: list.items,
    meta: list.meta,
    page: list.page,
    pageSize: list.pageSize,
    loading: list.loading,
    loadingMore: list.loadingMore,
    error: list.error,
    hasMore: list.hasMore,
    sentinelRef: list.sentinelRef,
    goToPage: list.goToPage,
    setPageSize: list.setPageSize,
    reload,
    detail,
    detailLoading,
    detailError,
    select,
    refreshDetail,
    simulateSePay,
    cancelPreview,
    cancel,
    closeDetail,
  };
}
