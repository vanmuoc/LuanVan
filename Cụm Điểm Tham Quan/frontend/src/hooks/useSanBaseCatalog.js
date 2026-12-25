import { useCallback, useEffect, useRef, useState } from 'react';
import { sanCatalogService } from '../services/san/sanCatalogService';
import { toApiError } from '../config/http';

/**
 * CRUD cho 4 danh mục gốc của Sàn (đối tượng vé, ngân hàng, loại DV, loại DTQ).
 * `kind` là đoạn URL: 'doi-tuong-ve' | 'ngan-hang' | 'loai-dich-vu' | 'loai-diem-tham-quan'.
 */
export function useSanBaseCatalog(kind) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const ticket = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const data = await sanCatalogService.listCatalog(kind);
      if (ticket === seq.current) setItems(data || []);
    } catch (err) {
      if (ticket === seq.current) setError(toApiError(err));
    } finally {
      if (ticket === seq.current) setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    reload();
  }, [reload]);

  const create = useCallback(
    async (payload) => {
      await sanCatalogService.createCatalog(kind, payload);
      await reload();
    },
    [kind, reload]
  );

  const update = useCallback(
    async (ma, payload) => {
      await sanCatalogService.updateCatalog(kind, ma, payload);
      await reload();
    },
    [kind, reload]
  );

  const remove = useCallback(
    async (ma) => {
      const res = await sanCatalogService.deleteCatalog(kind, ma);
      await reload();
      return res?.message;
    },
    [kind, reload]
  );

  return { items, loading, error, reload, create, update, remove };
}
