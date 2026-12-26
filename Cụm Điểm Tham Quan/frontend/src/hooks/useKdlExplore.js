import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { publicCatalogService } from '../services/common/publicCatalogService';
import { toApiError } from '../config/http';

const EMPTY = {
  q: '', kdv_ma: '', dmdvkdl_ma: '', dmdtq_ma: '', kgpvkdl_ma: '', ngay: '',
  ndv_ma: '', ldvkql_ma: '', ldtq_ma: '', gia_tu: '', gia_den: '',
};
const KEYS = Object.keys(EMPTY);

function readParams(sp) {
  const next = { ...EMPTY };
  for (const k of KEYS) {
    const v = sp.get(k);
    if (v !== null) next[k] = v;
  }
  return next;
}

/** Nạp KDL + toàn bộ Dịch vụ/Điểm tham quan đã duyệt theo 1 Khu du lịch (màn hình [KH-18]). */
export function useKdlExplore(slug) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => readParams(searchParams));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const syncUrl = useCallback((next) => {
    const params = {};
    for (const k of KEYS) {
      if (next[k]) params[k] = next[k];
    }
    setSearchParams(params, { replace: true });
  }, [setSearchParams]);

  const load = useCallback(async () => {
    if (!slug) {
      setError({ status: 404, message: 'Đường dẫn khu du lịch không hợp lệ' });
      setLoading(false);
      return;
    }
    const seq = ++seqRef.current;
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
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      syncUrl(next);
      return next;
    });
  }, [syncUrl]);

  const resetFilters = useCallback(() => {
    setFilters(EMPTY);
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  return { data, filters, updateFilters, resetFilters, loading, error, reload: load };
}
