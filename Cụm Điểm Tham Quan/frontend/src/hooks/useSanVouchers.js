import { useCallback } from 'react';
import { sanVoucherService } from '../services/san/sanVoucherService';
import { useInfiniteList } from './useInfiniteList';

/** CRUD mã giảm giá toàn sàn (cuộn-tải + chọn số dòng + nhảy trang). */
export function useSanVouchers() {
  const loader = useCallback(
    ({ page, pageSize }) => sanVoucherService.list({ page, pageSize }),
    []
  );
  const list = useInfiniteList(loader);

  const create = useCallback(async (payload) => {
    const res = await sanVoucherService.create(payload);
    list.reload();
    return res;
  }, [list]);

  const update = useCallback(async (ma, payload) => {
    const res = await sanVoucherService.update(ma, payload);
    await list.refreshLoaded();
    return res;
  }, [list]);

  const remove = useCallback(async (ma) => {
    const res = await sanVoucherService.remove(ma);
    if (list.items.length <= 1 && list.page > 1) list.goToPage(list.page - 1);
    else await list.refreshLoaded();
    return res?.message;
  }, [list]);

  return { ...list, create, update, remove };
}
