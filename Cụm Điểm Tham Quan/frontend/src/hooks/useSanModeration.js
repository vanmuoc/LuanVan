import { useCallback } from 'react';
import { useResourceList } from './useResourceList';
import { sanModerationService } from '../services/san/sanModerationService';

/**
 * Hàng đợi kiểm duyệt cho Sàn. `kind` là đoạn URL: 'dich-vu' | 'diem-tham-quan'.
 * `moderate` ghi quyết định rồi nạp lại danh sách (silent) để badge cập nhật ngay.
 */
export function useSanModeration(kind) {
  const loader = useCallback(() => sanModerationService.list(kind), [kind]);
  const { items, loading, error, reload } = useResourceList(loader);

  const moderate = useCallback(
    async (ma, payload) => {
      const res = await sanModerationService.moderate(kind, ma, payload);
      await reload({ silent: true });
      return res;
    },
    [kind, reload]
  );

  return { items, loading, error, reload, moderate };
}
