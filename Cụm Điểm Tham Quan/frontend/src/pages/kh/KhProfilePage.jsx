import { useEffect, useState } from 'react';
import { UserCircle2, Landmark, Lock, Save } from 'lucide-react';
import { useKhProfile } from '../../hooks/useKhProfile';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { KhBankAccountSection } from '../../components/kh/KhBankAccountSection';

export default function KhProfilePage() {
  const { user, bankAccounts, banks, loading, error, reload, updateInfo, changePwd, addBank, editBank, removeBank } =
    useKhProfile();
  const { updateProfileInSession } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('profile'); // 'profile' | 'bank'
  const [infoForm, setInfoForm] = useState({
    kh_ten: '',
    kh_gioitinh: '',
    kh_ngaysinh: '',
    kh_email: '',
  });
  const [pwdForm, setPwdForm] = useState({ mat_khau_cu: '', mat_khau_moi: '' });
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (user) {
      setInfoForm({
        kh_ten: user.kh_ten || '',
        kh_gioitinh: user.kh_gioitinh === true ? 'true' : user.kh_gioitinh === false ? 'false' : '',
        kh_ngaysinh: user.kh_ngaysinh ? String(user.kh_ngaysinh).slice(0, 10) : '',
        kh_email: user.kh_email || '',
      });
    }
  }, [user]);

  if (loading) return <PageSkeleton rows={3} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const handleSaveInfo = async (e) => {
    e.preventDefault();
    setSavingInfo(true);
    try {
      const updated = await updateInfo({
        ...infoForm,
        kh_gioitinh: infoForm.kh_gioitinh === '' ? null : infoForm.kh_gioitinh === 'true',
      });
      updateProfileInSession('KH', updated);
      toast.success('Đã cập nhật hồ sơ cá nhân');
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
      toast.success('Đổi mật khẩu thành công');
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
          Hồ sơ cá nhân &amp; Tài khoản nhận tiền
        </h1>
        <p className="text-sm text-slate-500">
          Quản lý thông tin liên hệ và tài khoản ngân hàng nhận tiền hoàn của bạn
        </p>
      </div>

      {/* Thanh chuyển 2 Tab tối ưu cho cả Điện thoại và Máy tính */}
      <div className="inline-flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
        <button
          type="button"
          onClick={() => setTab('profile')}
          className={`touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === 'profile' ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserCircle2 className="w-4 h-4" />
          <span>Hồ sơ &amp; Mật khẩu</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('bank')}
          className={`touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === 'bank' ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Landmark className="w-4 h-4" />
          <span>Tài khoản nhận tiền ({bankAccounts.length})</span>
        </button>
      </div>

      {tab === 'profile' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveInfo}
            className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-base font-bold text-slate-900">Thông tin cá nhân</h2>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Số điện thoại đăng nhập
              </label>
              <input
                type="text"
                readOnly
                value={user?.kh_sdt || ''}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-600 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Họ và tên *</label>
              <input
                type="text"
                required
                value={infoForm.kh_ten}
                onChange={(e) => setInfoForm((f) => ({ ...f, kh_ten: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Giới tính</label>
                <select
                  value={infoForm.kh_gioitinh}
                  onChange={(e) => setInfoForm((f) => ({ ...f, kh_gioitinh: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="">Chưa chọn</option>
                  <option value="true">Nam</option>
                  <option value="false">Nữ</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Ngày sinh</label>
                <input
                  type="date"
                  value={infoForm.kh_ngaysinh}
                  onChange={(e) => setInfoForm((f) => ({ ...f, kh_ngaysinh: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={infoForm.kh_email}
                onChange={(e) => setInfoForm((f) => ({ ...f, kh_email: e.target.value }))}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingInfo}
                className="touch-target inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{savingInfo ? 'Đang lưu...' : 'Lưu thông tin'}</span>
              </button>
            </div>
          </form>

          <form
            onSubmit={handleSavePwd}
            className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-brand-700" />
              <span>Đổi mật khẩu</span>
            </h2>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Mật khẩu hiện tại</label>
              <input
                type="password"
                required
                value={pwdForm.mat_khau_cu}
                onChange={(e) => setPwdForm((f) => ({ ...f, mat_khau_cu: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingPwd}
                className="touch-target inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60"
              >
                <span>{savingPwd ? 'Đang đổi...' : 'Cập nhật mật khẩu'}</span>
              </button>
            </div>
          </form>
        </div>
      ) : (
        <KhBankAccountSection
          accounts={bankAccounts}
          banks={banks}
          onAdd={async (data) => {
            await addBank(data);
            toast.success('Đã thêm tài khoản nhận tiền hoàn');
          }}
          onEdit={async (nhgMa, stk, data) => {
            await editBank(nhgMa, stk, data);
            toast.success('Đã cập nhật tài khoản nhận tiền hoàn');
          }}
          onRemove={async (nhgMa, stk) => {
            await removeBank(nhgMa, stk);
            toast.success('Đã xóa tài khoản nhận tiền hoàn');
          }}
          onError={(err) => toast.error(toApiError(err).message)}
        />
      )}
    </div>
  );
}
