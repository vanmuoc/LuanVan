import { useEffect, useState } from 'react';
import { ShieldCheck, Landmark, Lock, Save } from 'lucide-react';
import { useSanConfig } from '../../hooks/useSanConfig';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { SanSePayBankSection } from '../../components/san/SanSePayBankSection';

export default function SanConfigPage() {
  const { san, bankAccounts, banks, loading, error, reload, updateInfo, changePwd, saveBank, deleteBank } =
    useSanConfig();
  const { updateProfileInSession } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('bank'); // 'bank' | 'info'
  const [infoForm, setInfoForm] = useState({ stmdtdl_ten: '', stmdtdl_sdt: '' });
  const [pwdForm, setPwdForm] = useState({ mat_khau_cu: '', mat_khau_moi: '' });
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (san) {
      setInfoForm({
        stmdtdl_ten: san.stmdtdl_ten || '',
        stmdtdl_sdt: san.stmdtdl_sdt || '',
      });
    }
  }, [san]);

  if (loading) return <PageSkeleton rows={4} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const handleSaveInfo = async (e) => {
    e.preventDefault();
    setSavingInfo(true);
    try {
      const updated = await updateInfo(infoForm);
      updateProfileInSession('SAN', updated);
      toast.success('Cập nhật thông tin Sàn thành công');
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSavingInfo(false);
    }
  };

  const handleSavePwd = async (e) => {
    e.preventDefault();
    setSavingPwd(true);
    try {
      await changePwd(pwdForm);
      setPwdForm({ mat_khau_cu: '', mat_khau_moi: '' });
      toast.success('Đổi mật khẩu Admin Sàn thành công');
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          Hồ sơ Sàn &amp; Cấu hình Tài khoản nhận phí SePay
        </h1>
        <p className="text-sm text-slate-500">
          Quản lý thông tin Sàn TMĐT Du lịch và cấu hình Webhook SePay nhận tiền tất toán phí chiết khấu từ các Khu du lịch
        </p>
      </div>

      <div className="inline-flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
        <button
          type="button"
          onClick={() => setTab('bank')}
          className={`touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === 'bank' ? 'bg-ocean-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Landmark className="w-4 h-4" />
          <span>Tài khoản nhận tiền &amp; SePay ({bankAccounts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('info')}
          className={`touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === 'info' ? 'bg-ocean-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Thông tin Sàn &amp; Mật khẩu</span>
        </button>
      </div>

      {tab === 'bank' ? (
        <SanSePayBankSection
          accounts={bankAccounts}
          banks={banks}
          onSave={saveBank}
          onDelete={deleteBank}
          onSuccess={(msg) => toast.success(msg)}
          onError={(err) => toast.error(toApiError(err).message)}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveInfo}
            className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-base font-bold text-slate-900">Thông tin đơn vị Sàn TMĐT</h2>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Email đăng nhập Admin Sàn (Khóa cố định)
              </label>
              <input
                type="email"
                readOnly
                value={san?.stmdtdl_email || ''}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-600 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Tên Sàn TMĐT Du lịch *</label>
              <input
                type="text"
                required
                value={infoForm.stmdtdl_ten}
                onChange={(e) => setInfoForm((f) => ({ ...f, stmdtdl_ten: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-ocean-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Số điện thoại liên hệ Sàn (10 số bắt đầu bằng 0) *
              </label>
              <input
                type="tel"
                required
                value={infoForm.stmdtdl_sdt}
                onChange={(e) => setInfoForm((f) => ({ ...f, stmdtdl_sdt: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-ocean-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingInfo}
                className="touch-target inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ocean-700 hover:bg-ocean-800 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{savingInfo ? 'Đang lưu...' : 'Lưu thông tin Sàn'}</span>
              </button>
            </div>
          </form>

          <form
            onSubmit={handleSavePwd}
            className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-ocean-700" />
              <span>Đổi mật khẩu Admin Sàn</span>
            </h2>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Mật khẩu hiện tại</label>
              <input
                type="password"
                required
                value={pwdForm.mat_khau_cu}
                onChange={(e) => setPwdForm((f) => ({ ...f, mat_khau_cu: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-ocean-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Mật khẩu mới (&gt;= 8 ký tự gồm chữ &amp; số)
              </label>
              <input
                type="password"
                required
                value={pwdForm.mat_khau_moi}
                onChange={(e) => setPwdForm((f) => ({ ...f, mat_khau_moi: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-ocean-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingPwd}
                className="touch-target px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60"
              >
                {savingPwd ? 'Đang đổi...' : 'Cập nhật mật khẩu'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
