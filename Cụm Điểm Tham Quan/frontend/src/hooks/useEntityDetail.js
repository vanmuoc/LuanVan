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

  // Mở trang chi tiết (kể cả khi đi từ danh sách đang cuộn) luôn bắt đầu từ đầu trang.
  useEffect(() => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [type, slug]);

  return { data, loading, error, reload: load };
}
