import { useCallback, useEffect, useRef, useState } from 'react';
import { sanCatalogService } from '../services/san/sanCatalogService';
import { toApiError } from '../config/http';

/** Cây ngành dịch vụ (mảng phẳng + quan hệ cha–con) và lịch sử % chiết khấu theo ngành lá. */
export function useSanNganhTree() {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [impact, setImpact] = useState(null);
  const seq = useRef(0);

  const reload = useCallback(async (opts = {}) => {
    const ticket = ++seq.current;
    if (!opts.silent) setLoading(true);
    try {
      const data = await sanCatalogService.listNganh();
      if (ticket === seq.current) {
        setNodes(data || []);
        setError(null);
      }
    } catch (err) {
      if (ticket === seq.current) setError(toApiError(err));
    } finally {
      if (ticket === seq.current && !opts.silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const create = useCallback(
    async (payload) => {
      await sanCatalogService.createNganh(payload);
      await reload({ silent: true });
    },
    [reload]
  );

  const update = useCallback(
    async (ma, payload) => {
      await sanCatalogService.updateNganh(ma, payload);
      await reload({ silent: true });
    },
    [reload]
  );

  const remove = useCallback(
    async (ma) => {
      await sanCatalogService.deleteNganh(ma);
      await reload({ silent: true });
    },
    [reload]
  );

  const loadHistory = useCallback(async (ma) => {
    setHistoryLoading(true);
    try {
      const data = await sanCatalogService.listChietKhau(ma);
      setHistory(data || []);
      return data || [];
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const loadImpact = useCallback(async (ma) => {
    const data = await sanCatalogService.previewTacDong(ma);
    setImpact(data || null);
    return data || null;
  }, []);

  const refreshFee = useCallback(
    async (ma) => {
      await Promise.all([reload({ silent: true }), loadHistory(ma)]);
    },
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
    nodes, loading, error, reload, create, update, remove,
    history, historyLoading, impact, loadHistory, loadImpact,
    addChietKhau, updateChietKhau, removeChietKhau,
  };
}
