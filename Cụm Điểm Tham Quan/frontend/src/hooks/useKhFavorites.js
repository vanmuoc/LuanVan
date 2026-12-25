import { useCallback, useEffect, useState } from 'react';
import { khSocialService } from '../services/kh/khSocialService';
import { toApiError } from '../config/http';

const EMPTY = { dich_vu: [], diem_tham_quan: [], khu_du_lich: [] };
const LIST_KEY = {
  'dich-vu': 'dich_vu',
  'diem-tham-quan': 'diem_tham_quan',
  'khu-du-lich': 'khu_du_lich',
};
const SLUG_KEY = {
  'dich-vu': 'dvkdl_slug',
  'diem-tham-quan': 'dtq_slug',
  'khu-du-lich': 'kdl_slug',
};

/** Nạp 3 nhóm tương tác của Khách hàng và bỏ nhanh một mục khỏi danh sách. */
export function useKhFavorites() {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await khSocialService.getInteractions();
      setData({
        dich_vu: res?.dich_vu || [],
        diem_tham_quan: res?.diem_tham_quan || [],
        khu_du_lich: res?.khu_du_lich || [],
      });
      setError(null);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const remove = useCallback(async (type, slug) => {
    const res = await khSocialService.remove(type, slug);
    const listKey = LIST_KEY[type];
    const slugKey = SLUG_KEY[type];
    setData((prev) => ({
      ...prev,
      [listKey]: (prev[listKey] || []).filter((item) => item[slugKey] !== slug),
    }));
    return res;
  }, []);

  return { data, loading, error, reload, remove };
}
