import { useCallback } from 'react';
import { kdlVoucherService } from '../services/kdl/kdlVoucherService';
import { useInfiniteList } from './useInfiniteList';

/** CRUD mã giảm giá của KDL đang đăng nhập (cuộn-tải + chọn số dòng + nhảy trang). */
export function useKdlVouchers() {
  const loader = useCallback(
    ({ page, pageSize }) => kdlVoucherService.list({ page, pageSize }),
    []
  );
  const list = useInfiniteList(loader);

  const create = useCallback(async (payload) => {
    const res = await kdlVoucherService.create(payload);
    list.reload();
    return res;
  }, [list]);

  const update = useCallback(async (ma, payload) => {
    const res = await kdlVoucherService.update(ma, payload);
    await list.refreshLoaded();
    return res;
  }, [list]);

  const remove = useCallback(async (ma) => {
    const res = await kdlVoucherService.remove(ma);
    if (list.items.length <= 1 && list.page > 1) list.goToPage(list.page - 1);
    else await list.refreshLoaded();
    return res?.message;
  }, [list]);

  return { ...list, create, update, remove };
}
