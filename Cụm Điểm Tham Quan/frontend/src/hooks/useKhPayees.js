import { useCallback, useEffect, useState } from 'react';
import { khProfileService } from '../services/kh/khProfileService';
import { danhMucChungService } from '../services/common/danhMucChungService';
import { toApiError } from '../config/http';

/** Tài khoản nhận tiền hoàn của Khách + danh mục ngân hàng (chỉ tải ngân hàng khi cần thêm nhanh). */
export function useKhPayees() {
  const [accounts, setAccounts] = useState([]);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setAccounts((await khProfileService.listBankAccounts()) || []);
      setError(null);
    } catch (err) {
      setAccounts([]);
      setError(toApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const loadBanks = useCallback(async () => {
    if (banks.length > 0) return banks;
    const list = (await danhMucChungService.getNganHang()) || [];
    setBanks(list);
    return list;
  }, [banks.length]);

  const addAccount = useCallback(async (payload) => {
    const created = await khProfileService.createBankAccount(payload);
    await reload();
    return created;
  }, [reload]);

  return { accounts, banks, loading, error, reload, loadBanks, addAccount };
}
