import { useCallback, useEffect, useRef, useState } from 'react';
import { toApiError } from '../config/http';
import { PAGE_SIZES, readStoredPageSize, storePageSize } from '../utils/listPageSize';

const EMPTY_META = { page: 1, pageSize: PAGE_SIZES[0], total: 0, totalPages: 0 };
// Chuẩn hoá shape danh sách BE: `{items, meta}` | `{data, meta}` (okPage — hộp thư) | mảng trần.
const itemsOf = (res) => [res?.items, res?.data, res].find((value) => Array.isArray(value)) || [];
/** Danh sách "cuộn tới đâu tải tới đó" + footer chọn số dòng/số trang.
 * `loader({ page, pageSize })` phải ổn định (useCallback); đổi bộ lọc ⇒ đổi loader để nạp lại từ trang 1. */
export function useInfiniteList(loader) {
  const [pageSize, setSize] = useState(readStoredPageSize);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ ...EMPTY_META, pageSize });
  const [page, setPage] = useState(1);
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const sentinelRef = useRef(null);
  const seqRef = useRef(0);
  const appendingRef = useRef(false);

  const loadPage = useCallback(async (target, append) => {
    if (append && appendingRef.current) return;
    const seq = ++seqRef.current;
    if (append) {
      appendingRef.current = true;
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await loader({ page: target, pageSize });
      if (seq !== seqRef.current) return;
      const list = itemsOf(res);
      setItems((prev) => (append ? [...prev, ...list] : list));
      setMeta(res?.meta || { page: target, pageSize, total: list.length, totalPages: 1 });
      setPayload(res || null);
      setPage(target);
    } catch (err) {
      if (seq === seqRef.current) setError(toApiError(err));
    } finally {
      if (append) {
        appendingRef.current = false;
        setLoadingMore(false);
      }
      if (seq === seqRef.current) setLoading(false);
    }
  }, [loader, pageSize]);

  // Đổi loader (bộ lọc/tab/role) hoặc đổi số dòng ⇒ xoá danh sách cũ và nạp lại từ trang 1.
  useEffect(() => {
    setItems([]);
    setPayload(null);
    setMeta({ ...EMPTY_META, pageSize });
    setPage(1);
    loadPage(1, false);
  }, [loadPage]);
  const totalPages = Math.max(1, meta.totalPages || 0);
  const hasMore = page < totalPages;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore || loading || loadingMore) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadPage(page + 1, true);
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, page, loadPage]);
  const goToPage = useCallback((target) => {
    const next = Math.min(Math.max(Number(target) || 1, 1), totalPages);
    if (next === page) return;
    loadPage(next, false);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [loadPage, page, totalPages]);

  const setPageSize = useCallback((size) => {
    const next = Number(size);
    if (!PAGE_SIZES.includes(next) || next === pageSize) return;
    storePageSize(next); setSize(next);
  }, [pageSize]);

  const updateItems = useCallback((updater) => setItems((prev) => updater(prev)), []);
  // Nạp lại khoảng trang đang hiển thị sau khi xoá 1 dòng (tránh lệch offset), giữ nguyên số trang.
  const refreshLoaded = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoadingMore(true);
    try {
      const pages = await Promise.all(
        Array.from({ length: page }, (_, index) => loader({ page: index + 1, pageSize }))
      );
      if (seq !== seqRef.current) return;
      setItems(pages.flatMap((res) => itemsOf(res)));
      setMeta((prev) => pages[pages.length - 1]?.meta || prev);
      setError(null);
    } catch (err) {
      if (seq === seqRef.current) setError(toApiError(err));
    } finally {
      if (seq === seqRef.current) setLoadingMore(false);
    }
  }, [loader, page, pageSize]);

  const adjustTotal = useCallback((delta) => setMeta((prev) => {
    const total = Math.max(0, (prev.total || 0) + delta);
    return { ...prev, total, totalPages: total === 0 ? 0 : Math.ceil(total / pageSize) };
  }), [pageSize]);

  return {
    items, meta, page, pageSize, payload, loading, loadingMore, error, hasMore, sentinelRef,
    loadMore: () => loadPage(page + 1, true),
    goToPage, setPageSize, reload: () => loadPage(1, false), updateItems, adjustTotal, refreshLoaded,
  };
}
