import { useCallback, useEffect, useRef, useState } from 'react';
import { sanConfigService } from '../services/san/sanConfigService';
import { danhMucChungService } from '../services/common/danhMucChungService';
import { toApiError } from '../config/http';

export function useSanConfig() {
  const [san, setSan] = useState(null);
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
      const [cfgRes, bankCatalog] = await Promise.all([
        sanConfigService.getConfig(),
        danhMucChungService.getNganHang(),
      ]);
      if (ticket !== seq.current) return;
      setSan(cfgRes?.san || null);
      setBankAccounts(cfgRes?.tai_khoan_nhan_tien || []);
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
    const updated = await sanConfigService.updateConfig(payload);
    setSan(updated);
    return updated;
  }, []);

  const changePwd = useCallback(async (payload) => {
    await sanConfigService.changePassword(payload);
  }, []);

  const issueBankWebhookToken = useCallback(
    () => sanConfigService.createBankWebhookToken(),
    []
  );

  const saveBank = useCallback(async (editingKey, payload) => {
    if (editingKey) {
      await sanConfigService.updateBankAccount(
        editingKey.nhg_ma,
        editingKey.ttnt_stmdtdl_sotaikhoan,
        payload
      );
    } else {
      await sanConfigService.createBankAccount(payload);
    }
    const list = await sanConfigService.listBankAccounts();
    setBankAccounts(list || []);
  }, []);

  const deleteBank = useCallback(async (nhgMa, soTaiKhoan) => {
    await sanConfigService.deleteBankAccount(nhgMa, soTaiKhoan);
    const list = await sanConfigService.listBankAccounts();
    setBankAccounts(list || []);
  }, []);

  return {
    san,
    bankAccounts,
    banks,
    loading,
    error,
    reload,
    updateInfo,
    changePwd,
    issueBankWebhookToken,
    saveBank,
    deleteBank,
  };
}
