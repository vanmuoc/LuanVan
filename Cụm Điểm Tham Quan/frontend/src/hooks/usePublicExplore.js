import { useCallback, useEffect, useRef, useState } from 'react';
import { publicCatalogService } from '../services/common/publicCatalogService';
import { toApiError } from '../config/http';

const LOADERS = {
  'khu-du-lich': publicCatalogService.listKhuDuLich,
  'dich-vu': publicCatalogService.listDichVu,
  'diem-tham-quan': publicCatalogService.listDiemThamQuan,
};

const DEFAULT_SORTS = {
  'khu-du-lich': 'danh_gia',
  'dich-vu': 'pho_bien',
  'diem-tham-quan': 'pho_bien',
};

function defaultFilters(kind) {
  return {
    q: '',
    th_ma: '',
    xa_ma: '',
    sort: DEFAULT_SORTS[kind] || '',
    ndv_ma: '',
    loai_ma: '',
    gia_tu: '',
    gia_den: '',
    ngay: '',
  };
}

/** Nạp danh sách khám phá công khai (KDL / DV / DTQ) kèm bộ lọc & phân trang chống race-condition. */
export function usePublicExplore(kind) {
  const [filters, setFilters] = useState(() => defaultFilters(kind));
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const loader = LOADERS[kind];
    if (!loader) return;
    const seq = seqRef.current + 1;
    seqRef.current = seq;
    setLoading(true);
    try {
      const res = await loader({ ...filters, page, pageSize: 12 });
      if (seqRef.current !== seq) return;
      setItems(res.data);
      setMeta(res.meta);
      setError(null);
    } catch (err) {
      if (seqRef.current !== seq) return;
      setError(toApiError(err));
    } finally {
      if (seqRef.current === seq) setLoading(false);
    }
  }, [kind, filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  const updateFilters = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters(kind));
    setPage(1);
  }, [kind]);

  return { items, meta, page, setPage, filters, updateFilters, resetFilters, loading, error, reload: load };
}
