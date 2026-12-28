import { useCallback, useEffect, useState } from 'react';
import { khVoucherService } from '../services/kh/khVoucherService';
import { useInfiniteList } from './useInfiniteList';
import { useAuth } from '../contexts/AuthContext';
import { toApiError } from '../config/http';

const EMPTY = { san: [], kdl: [] };

/** Trang Săn voucher công khai (hoặc lọc riêng theo 1 KDL): nạp voucher và lưu/bỏ lưu theo tài khoản KH. */
export function useKhVouchers(kdlSlug = null) {
  const { khSession } = useAuth();
  const token = khSession?.token || null;
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyKey, setBusyKey] = useState(null);

  const reload = useCallback(async (opts = {}) => {
    if (!opts.silent) setLoading(true);
    try {
      const res = await khVoucherService.listPublic(kdlSlug ? { kdl_slug: kdlSlug } : null);
      setData({ san: res?.san || [], kdl: res?.kdl || [] });
      setError(null);
    } catch (err) {
      setError(toApiError(err));
    } finally {
      if (!opts.silent) setLoading(false);
    }
  }, [kdlSlug]);

  useEffect(() => {
    reload();
  }, [reload, token]);

  const toggleSave = useCallback(
    async (item) => {
      if (!token) return { needsLogin: true };
      setBusyKey(item.voucher_token);
      try {
        const res = item.da_luu
          ? await khVoucherService.unsave(item.loai, item.voucher_token)
          : await khVoucherService.save(item.loai, item.voucher_token);
        const saved = Boolean(res?.saved);
        const patch = (list) =>
          list.map((x) => (x.voucher_token === item.voucher_token ? { ...x, da_luu: saved } : x));
        setData((prev) => ({ san: patch(prev.san), kdl: patch(prev.kdl) }));
        return { saved };
      } finally {
        setBusyKey(null);
      }
    },
    [token]
  );

  return { data, loading, error, reload, toggleSave, busyKey };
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
      // Xoá dòng cuối cùng của một trang đã chọn ⇒ lùi về trang trước; còn lại thì nạp lại khoảng trang
      // đang hiển thị để không bị lệch offset (mục kế tiếp bị nhảy cóc).
      if (target.items.length <= 1 && target.page > 1) target.goToPage(target.page - 1);
      else target.refreshLoaded();
    } finally {
      setBusyKey(null);
    }
  }, [san, kdl]);

  return { san, kdl, remove, busyKey };
}
