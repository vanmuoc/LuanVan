import { useCallback } from 'react';
import { sanVoucherService } from '../services/san/sanVoucherService';
import { useResourceList } from './useResourceList';

/** CRUD mã giảm giá toàn sàn (cờ gửi thông báo chỉ áp dụng khi tạo mới). */
export function useSanVouchers() {
  const loader = useCallback(() => sanVoucherService.list(), []);
  const { items, loading, error, reload } = useResourceList(loader);

  const create = useCallback(
    async (payload) => {
      const res = await sanVoucherService.create(payload);
      await reload({ silent: true });
      return res;
    },
    [reload]
  );

  const update = useCallback(
    async (ma, payload) => {
      const res = await sanVoucherService.update(ma, payload);
      await reload({ silent: true });
      return res;
    },
    [reload]
  );

  const remove = useCallback(
    async (ma) => {
      const res = await sanVoucherService.remove(ma);
      await reload({ silent: true });
      return res?.message;
    },
    [reload]
  );

  return { items, loading, error, reload, create, update, remove };
}
