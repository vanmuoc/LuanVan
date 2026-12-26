import { useState } from 'react';
import { Lock } from 'lucide-react';
import { PasswordField } from './PasswordField';

const EMPTY_PWD = { mat_khau_cu: '', mat_khau_moi: '', xac_nhan_mat_khau: '' };

export function ChangePasswordCard({
  title = 'Đổi mật khẩu',
  variant = 'brand',
  className = '',
  saving = false,
  onSubmit,
  onValidationError,
}) {
  const [pwdForm, setPwdForm] = useState(EMPTY_PWD);

  const hasConfirm = pwdForm.xac_nhan_mat_khau.length > 0;
  const mismatch = hasConfirm && pwdForm.xac_nhan_mat_khau !== pwdForm.mat_khau_moi;
  const iconCls = variant === 'ocean' ? 'text-ocean-700' : 'text-brand-700';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      pwdForm.mat_khau_moi.length < 8 ||
      !/[A-Za-z]/.test(pwdForm.mat_khau_moi) ||
      !/\d/.test(pwdForm.mat_khau_moi)
    ) {
      onValidationError?.('Mật khẩu mới phải có ít nhất 8 ký tự, bao gồm cả chữ cái và chữ số');
      return;
    }
    if (pwdForm.mat_khau_moi !== pwdForm.xac_nhan_mat_khau) {
      onValidationError?.('Xác nhận mật khẩu mới không khớp, vui lòng kiểm tra lại');
      return;
    }
    const ok = await onSubmit?.(pwdForm);
    if (ok !== false) {
      setPwdForm(EMPTY_PWD);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm ${className}`}
    >
      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
        <Lock className={`w-4 h-4 ${iconCls}`} />
        <span>{title}</span>
      </h2>

      <PasswordField
        label="Mật khẩu hiện tại *"
        required
        variant={variant}
        autoComplete="current-password"
        value={pwdForm.mat_khau_cu}
        onChange={(e) => setPwdForm((f) => ({ ...f, mat_khau_cu: e.target.value }))}
        placeholder="Nhập mật khẩu đang dùng"
      />

      <PasswordField
        label="Mật khẩu mới (>= 8 ký tự gồm chữ & số) *"
        required
        variant={variant}
        autoComplete="new-password"
        value={pwdForm.mat_khau_moi}
        onChange={(e) => setPwdForm((f) => ({ ...f, mat_khau_moi: e.target.value }))}
        placeholder="Tối thiểu 8 ký tự gồm chữ & số"
      />

      <PasswordField
        label="Xác nhận mật khẩu mới *"
        required
        variant={variant}
        autoComplete="new-password"
        value={pwdForm.xac_nhan_mat_khau}
        onChange={(e) => setPwdForm((f) => ({ ...f, xac_nhan_mat_khau: e.target.value }))}
        placeholder="Nhập lại mật khẩu mới"
        error={mismatch ? 'Xác nhận mật khẩu mới chưa khớp' : ''}
      />

      <div className="pt-2 flex justify-end">
        <button
          type="submit"
          disabled={saving || mismatch}
          className="touch-target inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-60"
        >
          <span>{saving ? 'Đang đổi...' : 'Cập nhật mật khẩu'}</span>
        </button>
      </div>
    </form>
  );
}
