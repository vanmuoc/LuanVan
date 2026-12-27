import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError } from '../config/http';

const DAY_MS = 86400000;
const iso = (d) => d.toISOString().slice(0, 10);

/** Bộ lọc mặc định: 30 ngày gần nhất, gom theo ngày. */
export function defaultStatsRange() {
  const den = new Date();
  return { tu_ngay: iso(new Date(den.getTime() - 29 * DAY_MS)), den_ngay: iso(den), nhom_theo: 'ngay' };
}

/** [6B] Hook dùng chung cho Dashboard KDL & Sàn: giữ bộ lọc thời gian và tải lại khi đổi lọc. */
export function useStatsQuery(fetcher) {
  const [filters, setFilters] = useState(defaultStatsRange);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const res = await fetcher({ ...filters });
      if (seqRef.current !== seq) return;
      setData(res || null);
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, [fetcher, filters]);

  useEffect(() => { load(); }, [load]);

  const setFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => setFilters(defaultStatsRange()), []);

  return { filters, setFilter, resetFilters, data, loading, error, reload: load };
}
