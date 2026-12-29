import { useCallback, useState } from 'react';
import { khVoucherService } from '../services/kh/khVoucherService';
import { useInfiniteList } from './useInfiniteList';
import { useAuth } from '../contexts/AuthContext';

/** Trang Săn voucher công khai (hoặc lọc riêng theo 1 KDL): cuộn-tải 2 mục Sàn & KDL + lưu/bỏ lưu tại chỗ. */
export function useKhVouchers(kdlSlug = null) {
  const { khSession } = useAuth();
  const token = khSession?.token || null;
  const [busyKey, setBusyKey] = useState(null);

  const sanLoader = useCallback(
    ({ page, pageSize }) => (
      kdlSlug
        ? Promise.resolve({ items: [], meta: { page: 1, pageSize, total: 0, totalPages: 0 } })
        : khVoucherService.listPublic({ loai: 'san', page, pageSize })
    ),
    [kdlSlug, token]
  );
  const kdlLoader = useCallback(
    ({ page, pageSize }) => khVoucherService.listPublic({
      loai: 'kdl',
      ...(kdlSlug ? { kdl_slug: kdlSlug } : {}),
      page, pageSize,
    }),
    [kdlSlug, token]
  );

  const san = useInfiniteList(sanLoader);
  const kdl = useInfiniteList(kdlLoader);

  const toggleSave = useCallback(async (item) => {
    if (!token) return { needsLogin: true };
    setBusyKey(item.voucher_token);
    try {
      const res = item.da_luu
        ? await khVoucherService.unsave(item.loai, item.voucher_token)
        : await khVoucherService.save(item.loai, item.voucher_token);
      const saved = Boolean(res?.saved);
      const target = item.loai === 'kdl' ? kdl : san;
      target.updateItems((list) =>
        list.map((x) => (x.voucher_token === item.voucher_token ? { ...x, da_luu: saved } : x))
      );
      return { saved };
    } finally {
      setBusyKey(null);
    }
  }, [token, san, kdl]);

  return {
    san, kdl,
    data: { san: san.items, kdl: kdl.items },
    loading: san.loading || kdl.loading,
    error: san.error || kdl.error,
    reload: () => { san.reload(); kdl.reload(); },
    toggleSave, busyKey,
  };
}

/** Kho voucher đã lưu của KH: 2 danh sách cuộn-tải độc lập (Sàn / KDL), BE tự dọn mã hết hiệu lực. */
export function useKhWallet() {
  const sanLoader = useCallback(
    ({ page, pageSize }) => khVoucherService.listWallet({ loai: 'san', page, pageSize }),
    []
  );
  const kdlLoader = useCallback(
    ({ page, pageSize }) => khVoucherService.listWallet({ loai: 'kdl', page, pageSize }),
    []
  );
  const san = useInfiniteList(sanLoader);
  const kdl = useInfiniteList(kdlLoader);
  const [busyKey, setBusyKey] = useState(null);

  const remove = useCallback(async (item) => {
    setBusyKey(item.voucher_token);
    try {
      await khVoucherService.unsave(item.loai, item.voucher_token);
      const target = item.loai === 'kdl' ? kdl : san;
      target.updateItems((list) => list.filter((x) => x.voucher_token !== item.voucher_token));
      target.adjustTotal(-1);
      if (target.items.length <= 1 && target.page > 1) target.goToPage(target.page - 1);
      else target.refreshLoaded();
    } finally {
      setBusyKey(null);
    }
  }, [san, kdl]);

  return { san, kdl, remove, busyKey };
}
