import { useState } from 'react';
import { Plus } from 'lucide-react';
import { KhBankModalForm } from './KhBankModalForm';
import { toApiError } from '../../config/http';

const EMPTY_FORM = { nhg_ma: '', ttnt_kh_sotaikhoan: '', ttnt_kh_tenchutaikhoan: '', ttnt_kh_macdinh: false };
const keyOf = (a) => `${a.nhg_ma}|${a.ttnt_kh_sotaikhoan}`;

/** Chọn nhanh tài khoản nhận tiền hoàn, kèm form thêm mới ngay trong luồng hủy đơn. */
export function CancelPayeePicker({ accounts = [], banks = [], onLoadBanks, onAddAccount, value, onChange }) {
  const [openForm, setOpenForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const openAdd = async () => {
    setError(null);
    setForm(EMPTY_FORM);
    setOpenForm(true);
    try {
      await onLoadBanks?.();
    } catch (err) {
      setError(toApiError(err).message);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await onAddAccount?.({ ...form, ttnt_kh_tenchutaikhoan: form.ttnt_kh_tenchutaikhoan.trim() });
      if (created) onChange?.(keyOf(created));
      setOpenForm(false);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor="cancel-payee" className="block text-sm font-semibold text-slate-700">
        Tài khoản nhận tiền hoàn
      </label>
      <div className="flex gap-2">
        <select
          id="cancel-payee"
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">-- Chọn tài khoản --</option>
          {accounts.map((account) => (
            <option key={keyOf(account)} value={keyOf(account)}>
              {account.nhg_ten} · {account.ttnt_kh_sotaikhoan} · {account.ttnt_kh_tenchutaikhoan}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1 rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-800 hover:bg-brand-100"
        >
          <Plus className="h-3.5 w-3.5" /> Thêm
        </button>
      </div>
      {accounts.length === 0 && (
        <p className="text-xs font-medium text-amber-700">
          Bạn chưa có tài khoản nhận tiền. Bấm “Thêm” để lưu tài khoản nhận hoàn tiền.
        </p>
      )}
      {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
      <KhBankModalForm
        open={openForm}
        editing={false}
        form={form}
        setForm={setForm}
        banks={banks}
        submitting={busy}
        onClose={() => setOpenForm(false)}
        onSubmit={submit}
      />
    </div>
  );
}
