import { useCallback, useEffect, useRef, useState } from 'react';
import { kdlOrderService } from '../services/kdl/kdlOrderService';
import { toApiError } from '../config/http';

const EMPTY_META = { page: 1, pageSize: 20, total: 0, totalPages: 0 };

/** Danh sách phần đơn thuộc KDL + chi tiết vé/check-in của một đơn. */
export function useKdlOrders() {
  const [filters, setFilters] = useState({ trangthai: '', tu_ngay: '', den_ngay: '', q: '' });
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const detailTokenRef = useRef(null);

  const reload = useCallback(async (opts = {}) => {
    if (!opts.silent) setLoading(true);
    try {
      const data = await kdlOrderService.list({ page, pageSize: 10, ...filters });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setMeta(data?.meta || EMPTY_META);
      setError(null);
    } catch (err) {
      setItems([]);
      setError(toApiError(err));
    } finally {
      if (!opts.silent) setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    reload();
  }, [reload]);

  const updateFilter = useCallback((patch) => {
    setFilters((cur) => ({ ...cur, ...patch }));
    setPage(1);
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

  // Quét/nhập mã vé → mở đúng đơn chứa vé và trả mã vé để trang tự chọn sẵn.
  const scan = useCallback(async (code) => {
    const found = await kdlOrderService.scan(code);
    await loadDetail(found.hd_token);
    return found.ma_ve;
  }, [loadDetail]);

  const runAction = useCallback(async (action, payload) => {
    const result = await action(payload);
    await refreshDetail();
    await reload({ silent: true });
    return result;
  }, [refreshDetail, reload]);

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
    filters, updateFilter, page, setPage, items, meta, loading, error, reload,
    detail, detailLoading, detailError, loadDetail, refreshDetail, closeDetail,
    scan, checkin, undo, complete,
  };
}
