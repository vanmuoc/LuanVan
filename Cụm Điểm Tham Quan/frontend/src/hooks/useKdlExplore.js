import { useCallback, useEffect, useRef, useState } from 'react';
import { publicCatalogService } from '../services/common/publicCatalogService';
import { toApiError } from '../config/http';

const EMPTY = {
  q: '', kdv_ma: '', dmdvkdl_ma: '', dmdtq_ma: '', kgpvkdl_ma: '', ngay: '',
  ndv_ma: '', ldvkql_ma: '', ldtq_ma: '', gia_tu: '', gia_den: '',
};

/** Nạp KDL + toàn bộ Dịch vụ/Điểm tham quan đã duyệt theo 1 Khu du lịch (màn hình [KH-18]). */
export function useKdlExplore(slug) {
  const [filters, setFilters] = useState(EMPTY);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    if (!slug) {
      setError({ status: 404, message: 'Đường dẫn khu du lịch không hợp lệ' });
      setLoading(false);
      return;
    }
    const seq = seqRef.current + 1;
    seqRef.current = seq;
    setLoading(true);
    try {
      const res = await publicCatalogService.getKdlSanPham(slug, filters);
      if (seqRef.current !== seq) return;
      setData(res);
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, [slug, filters]);

  useEffect(() => {
    load();
  }, [load]);

  const updateFilters = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => setFilters(EMPTY), []);

  return { data, filters, updateFilters, resetFilters, loading, error, reload: load };
}
