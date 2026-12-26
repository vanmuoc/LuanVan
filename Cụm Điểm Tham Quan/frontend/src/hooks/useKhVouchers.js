import { useCallback, useEffect, useState } from 'react';
import { khVoucherService } from '../services/kh/khVoucherService';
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

/** Kho voucher đã lưu của KH: BE tự dọn mã hết hiệu lực và gửi thông báo. */
export function useKhWallet() {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyKey, setBusyKey] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await khVoucherService.listWallet();
      setData({ san: res?.san || [], kdl: res?.kdl || [] });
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

  const remove = useCallback(async (item) => {
    setBusyKey(item.voucher_token);
    try {
      await khVoucherService.unsave(item.loai, item.voucher_token);
      setData((prev) => {
        const next = { san: [...prev.san], kdl: [...prev.kdl] };
        next[item.loai] = next[item.loai].filter((x) => x.voucher_token !== item.voucher_token);
        return next;
      });
    } finally {
      setBusyKey(null);
    }
  }, []);

  return { data, loading, error, reload, remove, busyKey };
}
