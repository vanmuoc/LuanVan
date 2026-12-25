import { useCallback, useEffect, useState } from 'react';
import { publicCatalogService } from '../services/common/publicCatalogService';
import { toApiError } from '../config/http';

const LOADERS = {
  'khu-du-lich': publicCatalogService.getKhuDuLich,
  'dich-vu': publicCatalogService.getDichVu,
  'diem-tham-quan': publicCatalogService.getDiemThamQuan,
};

/** Nạp chi tiết công khai theo slug; trả kèm is_preview/ly_do do BE quyết định. */
export function useEntityDetail(type, slug) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    const loader = LOADERS[type];
    if (!loader || !slug) {
      setError({ status: 404, message: 'Đường dẫn chi tiết không hợp lệ' });
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setData(await loader(slug));
      setError(null);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, [type, slug]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
