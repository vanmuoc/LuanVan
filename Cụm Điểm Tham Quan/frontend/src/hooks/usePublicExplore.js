import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { publicCatalogService } from '../services/common/publicCatalogService';
import { toApiError } from '../config/http';
import { PAGE_SIZES, readStoredPageSize, storePageSize } from '../utils/listPageSize';

const LOADERS = {
  'khu-du-lich': publicCatalogService.listKhuDuLich,
  'dich-vu': publicCatalogService.listDichVu,
  'diem-tham-quan': publicCatalogService.listDiemThamQuan,
};

const DEFAULT_SORTS = { 'khu-du-lich': 'danh_gia', 'dich-vu': 'pho_bien', 'diem-tham-quan': 'pho_bien' };
const KEYS = ['q', 'th_ma', 'xa_ma', 'sort', 'ndv_ma', 'loai_ma', 'gia_tu', 'gia_den', 'ngay'];

const defaultFilters = (kind) => ({
  q: '', th_ma: '', xa_ma: '', sort: DEFAULT_SORTS[kind] || '',
  ndv_ma: '', loai_ma: '', gia_tu: '', gia_den: '', ngay: '',
});

function readFromParams(kind, sp) {
  const base = defaultFilters(kind);
  for (const k of KEYS) {
    const val = sp.get(k);
    if (val !== null) base[k] = val;
  }
  const p = Number(sp.get('page'));
  const rawSize = Number(sp.get('pageSize'));
  return {
    filters: base,
    page: Number.isInteger(p) && p > 0 ? p : 1,
    pageSize: PAGE_SIZES.includes(rawSize) ? rawSize : readStoredPageSize(PAGE_SIZES[0]),
  };
}

/** Nạp danh sách khám phá công khai (KDL / DV / DTQ) đồng bộ URL query params (kèm page & pageSize). */
export function usePublicExplore(kind) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = readFromParams(kind, searchParams);
  const [filters, setFilters] = useState(initial.filters);
  const [page, setPageState] = useState(initial.page);
  const [pageSize, setPageSizeState] = useState(initial.pageSize);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const syncUrl = useCallback((nextFilters, nextPage, nextSize) => {
    const def = defaultFilters(kind);
    const params = {};
    for (const k of KEYS) {
      if (nextFilters[k] && nextFilters[k] !== def[k]) params[k] = nextFilters[k];
    }
    if (nextPage > 1) params.page = String(nextPage);
    if (nextSize !== PAGE_SIZES[0]) params.pageSize = String(nextSize);
    setSearchParams(params, { replace: true });
  }, [kind, setSearchParams]);

  const load = useCallback(async () => {
    const loader = LOADERS[kind];
    if (!loader) return;
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const res = await loader({ ...filters, page, pageSize });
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
  }, [kind, filters, page, pageSize]);

  useEffect(() => { load(); }, [load]);

  const setPage = useCallback((nextPage) => {
    const totalPages = Math.max(1, meta?.totalPages || 1);
    const clamped = Math.min(Math.max(Number(nextPage) || 1, 1), totalPages);
    setPageState(clamped);
    syncUrl(filters, clamped, pageSize);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [filters, meta?.totalPages, pageSize, syncUrl]);

  const setPageSize = useCallback((nextSize) => {
    const size = Number(nextSize);
    if (!PAGE_SIZES.includes(size) || size === pageSize) return;
    storePageSize(size);
    setPageSizeState(size);
    setPageState(1);
    syncUrl(filters, 1, size);
  }, [filters, pageSize, syncUrl]);

  const updateFilters = useCallback((patch) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      syncUrl(next, 1, pageSize);
      return next;
    });
    setPageState(1);
  }, [pageSize, syncUrl]);

  const resetFilters = useCallback(() => {
    const def = defaultFilters(kind);
    setFilters(def);
    setPageState(1);
    syncUrl(def, 1, pageSize);
  }, [kind, pageSize, syncUrl]);

  return { items, meta, page, pageSize, setPage, setPageSize, filters, updateFilters, resetFilters, loading, error, reload: load };
}
