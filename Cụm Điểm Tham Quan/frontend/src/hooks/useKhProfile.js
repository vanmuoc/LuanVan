import { useCallback, useEffect, useRef, useState } from 'react';
import { khProfileService } from '../services/kh/khProfileService';
import { danhMucChungService } from '../services/common/danhMucChungService';
import { toApiError } from '../config/http';

export function useKhProfile() {
  const [user, setUser] = useState(null);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const seq = useRef(0);

  const reload = useCallback(async () => {
    const ticket = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const [profileRes, bankCatalog] = await Promise.all([
        khProfileService.getProfile(),
        danhMucChungService.getNganHang(),
      ]);
      if (ticket !== seq.current) return;
      setUser(profileRes?.user || null);
      setBankAccounts(profileRes?.tai_khoan_nhan_tien || []);
      setBanks(bankCatalog || []);
    } catch (err) {
      if (ticket === seq.current) setError(toApiError(err));
    } finally {
      if (ticket === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const updateInfo = useCallback(async (payload) => {
    const updated = await khProfileService.updateProfile(payload);
    setUser(updated);
    return updated;
  }, []);

  const changePwd = useCallback(async (payload) => {
    await khProfileService.changePassword(payload);
  }, []);

  const addBank = useCallback(async (payload) => {
    await khProfileService.createBankAccount(payload);
    const list = await khProfileService.listBankAccounts();
    setBankAccounts(list || []);
  }, []);

  const editBank = useCallback(async (nhgMa, soTaiKhoan, payload) => {
    await khProfileService.updateBankAccount(nhgMa, soTaiKhoan, payload);
    const list = await khProfileService.listBankAccounts();
    setBankAccounts(list || []);
  }, []);

  const removeBank = useCallback(async (nhgMa, soTaiKhoan) => {
    await khProfileService.deleteBankAccount(nhgMa, soTaiKhoan);
    const list = await khProfileService.listBankAccounts();
    setBankAccounts(list || []);
  }, []);

  return {
    user,
    bankAccounts,
    banks,
    loading,
    error,
    reload,
    updateInfo,
    changePwd,
    addBank,
    editBank,
    removeBank,
  };
}
