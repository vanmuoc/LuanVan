import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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

const KEYS = ['q', 'th_ma', 'xa_ma', 'sort', 'ndv_ma', 'loai_ma', 'gia_tu', 'gia_den', 'ngay'];

function defaultFilters(kind) {
  return {
    q: '', th_ma: '', xa_ma: '', sort: DEFAULT_SORTS[kind] || '',
    ndv_ma: '', loai_ma: '', gia_tu: '', gia_den: '', ngay: '',
  };
}

function readFromParams(kind, sp) {
  const base = defaultFilters(kind);
  for (const k of KEYS) {
    const val = sp.get(k);
    if (val !== null) base[k] = val;
  }
  const p = Number(sp.get('page'));
  return { filters: base, page: Number.isInteger(p) && p > 0 ? p : 1 };
}

/** Nạp danh sách khám phá công khai (KDL / DV / DTQ) đồng bộ URL query params & chống race-condition. */
export function usePublicExplore(kind) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = readFromParams(kind, searchParams);
  const [filters, setFilters] = useState(initial.filters);
  const [page, setPageState] = useState(initial.page);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const syncUrl = useCallback((nextFilters, nextPage) => {
    const def = defaultFilters(kind);
    const params = {};
    for (const k of KEYS) {
      if (nextFilters[k] && nextFilters[k] !== def[k]) params[k] = nextFilters[k];
    }
    if (nextPage > 1) params.page = String(nextPage);
    setSearchParams(params, { replace: true });
  }, [kind, setSearchParams]);

  const load = useCallback(async () => {
    const loader = LOADERS[kind];
    if (!loader) return;
    const seq = ++seqRef.current;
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

  const setPage = useCallback((nextPage) => {
    setPageState(nextPage);
    syncUrl(filters, nextPage);
  }, [filters, syncUrl]);

  const updateFilters = useCallback((patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      syncUrl(next, 1);
      return next;
    });
    setPageState(1);
  }, [syncUrl]);

  const resetFilters = useCallback(() => {
    const def = defaultFilters(kind);
    setFilters(def);
    setPageState(1);
    setSearchParams({}, { replace: true });
  }, [kind, setSearchParams]);

  return { items, meta, page, setPage, filters, updateFilters, resetFilters, loading, error, reload: load };
}
