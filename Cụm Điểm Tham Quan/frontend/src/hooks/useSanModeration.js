import { useCallback, useState } from 'react';
import { useInfiniteList } from './useInfiniteList';
import { sanModerationService } from '../services/san/sanModerationService';

/**
 * Hàng đợi kiểm duyệt cho Sàn (`dich-vu` | `diem-tham-quan`) — phân trang từ server + cuộn-tải + nhảy trang.
 */
export function useSanModeration(kind) {
  const [filterTab, setFilterTab] = useState('ALL');

  const loader = useCallback(
    ({ page, pageSize }) => sanModerationService.list(kind, {
      page, pageSize,
      ...(filterTab !== 'ALL' ? { trang_thai: filterTab } : {}),
    }),
    [kind, filterTab]
  );
  const list = useInfiniteList(loader);

  const moderate = useCallback(async (ma, payload) => {
    const res = await sanModerationService.moderate(kind, ma, payload);
    await list.refreshLoaded();
    return res;
  }, [kind, list]);

  const counts = list.payload?.counts || { ALL: list.meta.total };

  return { ...list, counts, filterTab, setFilterTab, moderate };
}
