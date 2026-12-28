import { useCallback, useEffect, useState } from 'react';
import { khSocialService } from '../services/kh/khSocialService';
import { useInfiniteList } from './useInfiniteList';

const LOAI = { dich_vu: 'dich-vu', diem_tham_quan: 'diem-tham-quan', khu_du_lich: 'khu-du-lich' };
const SLUG_KEY = { 'dich-vu': 'dvkdl_slug', 'diem-tham-quan': 'dtq_slug', 'khu-du-lich': 'kdl_slug' };
const EMPTY_COUNTS = { dich_vu: 0, diem_tham_quan: 0, khu_du_lich: 0 };

/** 3 tab Yêu thích/Đang theo dõi: mỗi tab cuộn tới đâu tải tới đó, số lượng lấy từ BE. */
export function useKhFavorites() {
  const [tab, setTabState] = useState('dich_vu');
  const loader = useCallback(({ page, pageSize }) => khSocialService.getInteractions({
    loai: LOAI[tab], page, pageSize,
  }), [tab]);
  const list = useInfiniteList(loader);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const { payload, updateItems, adjustTotal, items, page, goToPage, refreshLoaded } = list;

  useEffect(() => {
    if (payload?.so_luong) setCounts(payload.so_luong);
  }, [payload]);

  const setTab = useCallback((next) => {
    if (LOAI[next]) setTabState(next);
  }, []);

  const remove = useCallback(async (type, slug) => {
    const res = await khSocialService.remove(type, slug);
    const key = type === 'khu-du-lich' ? 'khu_du_lich' : type;
    updateItems((items) => items.filter((item) => item[SLUG_KEY[type]] !== slug));
    adjustTotal(-1);
    setCounts((prev) => ({ ...prev, [key]: Math.max(0, (prev[key] || 0) - 1) }));
    // Xoá dòng cuối cùng của một trang đã chọn ⇒ lùi về trang trước; còn lại thì nạp lại khoảng trang
    // đang hiển thị để không bị lệch offset (mục kế tiếp bị nhảy cóc).
    if (items.length <= 1 && page > 1) goToPage(page - 1);
    else refreshLoaded();
    return res;
  }, [updateItems, adjustTotal, items.length, page, goToPage, refreshLoaded]);

  return { tab, setTab, counts, remove, ...list };
}
