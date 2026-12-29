import { useCallback, useRef, useState } from 'react';
import { kdlOrderService } from '../services/kdl/kdlOrderService';
import { useInfiniteList } from './useInfiniteList';
import { toApiError } from '../config/http';

/** Danh sách phần đơn thuộc KDL (cuộn-tải + nhảy trang) + chi tiết vé/check-in của một đơn. */
export function useKdlOrders() {
  const [filters, setFilters] = useState({ trangthai: '', tu_ngay: '', den_ngay: '', q: '' });
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const detailTokenRef = useRef(null);

  const loader = useCallback(
    ({ page, pageSize }) => kdlOrderService.list({ page, pageSize, ...filters }),
    [filters]
  );
  const list = useInfiniteList(loader);

  const updateFilter = useCallback((patch) => {
    setFilters((cur) => ({ ...cur, ...patch }));
  }, []);

  const loadDetail = useCallback(async (hdToken) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const data = await kdlOrderService.detail(hdToken);
      setDetail(data);
      detailTokenRef.current = hdToken;
      return data;
    } catch (err) {
      setDetail(null);
      setDetailError(toApiError(err));
      return null;
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const refreshDetail = useCallback(
    async () => (detailTokenRef.current ? loadDetail(detailTokenRef.current) : null),
    [loadDetail]
  );

  const closeDetail = useCallback(() => {
    setDetail(null);
    setDetailError(null);
    detailTokenRef.current = null;
  }, []);

  const scan = useCallback(async (code) => {
    const found = await kdlOrderService.scan(code);
    await loadDetail(found.hd_token);
    return found.ma_ve;
  }, [loadDetail]);

  const runAction = useCallback(async (action, payload) => {
    const result = await action(payload);
    await refreshDetail();
    await list.refreshLoaded();
    return result;
  }, [refreshDetail, list]);

  const checkin = useCallback(
    (veMaList, ghichu) => runAction(kdlOrderService.checkin, {
      hd_token: detailTokenRef.current, ve_ma_list: veMaList, ghichu,
    }),
    [runAction]
  );

  const undo = useCallback(
    (veMaList) => runAction(kdlOrderService.undo, {
      hd_token: detailTokenRef.current, ve_ma_list: veMaList,
    }),
    [runAction]
  );

  const complete = useCallback(
    () => runAction(kdlOrderService.complete, { hd_token: detailTokenRef.current }),
    [runAction]
  );

  return {
    ...list,
    filters, updateFilter,
    detail, detailLoading, detailError, loadDetail, refreshDetail, closeDetail,
    scan, checkin, undo, complete,
  };
}
