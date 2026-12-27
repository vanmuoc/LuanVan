import { useCallback, useEffect, useRef, useState } from 'react';
import { sanCatalogService } from '../services/san/sanCatalogService';
import { toApiError } from '../config/http';

/** Cây ngành dịch vụ (mảng phẳng + quan hệ cha–con) và lịch sử % chiết khấu theo ngành lá. */
export function useSanNganhTree() {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [impact, setImpact] = useState(null);
  const [asOf, setAsOf] = useState(null);
  const seq = useRef(0);
  const firstLoad = useRef(true);

  const reload = useCallback(async (opts = {}) => {
    // `opts` có thể là MouseEvent (dùng làm onRetry) nên chỉ nhận cờ `silent` kiểu boolean.
    const silent = opts.silent === true;
    const ticket = ++seq.current;
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await sanCatalogService.listNganh(asOf);
      if (ticket === seq.current) {
        setNodes(Array.isArray(data) ? data : data?.nodes || []);
        setError(null);
      }
    } catch (err) {
      if (ticket === seq.current) setError(toApiError(err));
    } finally {
      // Luôn tắt skeleton/tải nền cho request mới nhất: StrictMode gọi effect 2 lần khi mount,
      // nếu chỉ tắt ở nhánh non-silent thì request thắng cuộc là silent → trang treo skeleton mãi.
      if (ticket === seq.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [asOf]);

  useEffect(() => {
    reload({ silent: !firstLoad.current });
    firstLoad.current = false;
  }, [reload]);

  /** Ghi CRUD ngành rồi tải lại cây ở nền (không nháy skeleton). */
  const mutate = useCallback(
    async (fn) => {
      await fn();
      await reload({ silent: true });
    },
    [reload]
  );
  const create = useCallback((payload) => mutate(() => sanCatalogService.createNganh(payload)), [mutate]);
  const update = useCallback((ma, payload) => mutate(() => sanCatalogService.updateNganh(ma, payload)), [mutate]);
  const remove = useCallback((ma) => mutate(() => sanCatalogService.deleteNganh(ma)), [mutate]);

  const loadHistory = useCallback(async (ma) => {
    setHistoryLoading(true);
    try {
      const data = await sanCatalogService.listChietKhau(ma, asOf);
      setHistory(data || []);
      return data || [];
    } finally {
      setHistoryLoading(false);
    }
  }, [asOf]);

  const loadImpact = useCallback(async (ma) => {
    const data = await sanCatalogService.previewTacDong(ma);
    setImpact(data || null);
    return data || null;
  }, []);

  const refreshFee = useCallback(
    (ma) => Promise.all([reload({ silent: true }), loadHistory(ma)]),
    [reload, loadHistory]
  );
  const addChietKhau = useCallback(
    async (ma, payload) => {
      const data = await sanCatalogService.addChietKhau(ma, payload);
      await refreshFee(ma);
      return data;
    },
    [refreshFee]
  );
  const updateChietKhau = useCallback(
    async (ma, thoidiem, payload) => {
      const data = await sanCatalogService.updateChietKhau(ma, thoidiem, payload);
      await refreshFee(ma);
      return data;
    },
    [refreshFee]
  );
  const removeChietKhau = useCallback(
    async (ma, thoidiem) => {
      const data = await sanCatalogService.removeChietKhau(ma, thoidiem);
      await refreshFee(ma);
      return data;
    },
    [refreshFee]
  );

  return {
    nodes, loading, refreshing, error, reload, create, update, remove,
    history, historyLoading, impact, loadHistory, loadImpact,
    addChietKhau, updateChietKhau, removeChietKhau,
    asOf, setAsOf,
  };
}
