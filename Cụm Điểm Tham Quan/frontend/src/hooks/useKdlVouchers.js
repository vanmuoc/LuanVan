import { useCallback } from 'react';
import { kdlVoucherService } from '../services/kdl/kdlVoucherService';
import { useResourceList } from './useResourceList';

/** CRUD mã giảm giá của KDL đang đăng nhập (BE tự tính tổng giờ hiệu lực). */
export function useKdlVouchers() {
  const loader = useCallback(() => kdlVoucherService.list(), []);
  const { items, loading, error, reload } = useResourceList(loader);

  const create = useCallback(
    async (payload) => {
      const res = await kdlVoucherService.create(payload);
      await reload({ silent: true });
      return res;
    },
    [reload]
  );

  const update = useCallback(
    async (ma, payload) => {
      const res = await kdlVoucherService.update(ma, payload);
      await reload({ silent: true });
      return res;
    },
    [reload]
  );

  const remove = useCallback(
    async (ma) => {
      const res = await kdlVoucherService.remove(ma);
      await reload({ silent: true });
      return res?.message;
    },
    [reload]
  );

  return { items, loading, error, reload, create, update, remove };
}
