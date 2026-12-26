import { useCallback, useEffect, useState } from 'react';
import { khOrderService } from '../services/kh/khOrderService';
import { toApiError } from '../config/http';

const EMPTY_COUNTS = { hom_nay: 0, sap_di: 0, da_dung: 0 };

/** Vé điện tử của khách, chia nhóm Hôm nay / Sắp đi / Đã dùng. */
export function useKhTickets() {
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [nhom, setNhom] = useState('hom_nay');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async (opts = {}) => {
    if (!opts.silent) setLoading(true);
    try {
      const data = await khOrderService.myTickets();
      const list = Array.isArray(data?.items) ? data.items : [];
      const nextCounts = data?.nhom || EMPTY_COUNTS;
      setItems(list);
      setCounts(nextCounts);
      setError(null);
      setNhom((cur) => {
        if ((nextCounts[cur] || 0) > 0) return cur;
        const first = ['hom_nay', 'sap_di', 'da_dung'].find((key) => (nextCounts[key] || 0) > 0);
        return first || cur;
      });
    } catch (err) {
      setItems([]);
      setError(toApiError(err));
    } finally {
      if (!opts.silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return {
    items,
    filtered: items.filter((ticket) => ticket.nhom === nhom),
    counts,
    nhom,
    setNhom,
    loading,
    error,
    reload,
  };
}
