import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { PasswordField } from '../../components/common/PasswordField';
import { toApiError } from '../../config/http';
import { ROUTES } from '../../constants/routes';

export default function KhRegisterPage() {
  const { registerKh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    kh_ten: '',
    kh_sdt: '',
    mat_khau: '',
    xac_nhan_mat_khau: '',
    kh_gioitinh: '',
    kh_ngaysinh: '',
    kh_email: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const pwdMismatch =
    form.xac_nhan_mat_khau.length > 0 && form.xac_nhan_mat_khau !== form.mat_khau;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.mat_khau.length < 8 || !/[A-Za-z]/.test(form.mat_khau) || !/\d/.test(form.mat_khau)) {
      toast.error('Mật khẩu phải có ít nhất 8 ký tự, bao gồm cả chữ cái và chữ số');
      return;
    }
    if (form.mat_khau !== form.xac_nhan_mat_khau) {
      toast.error('Xác nhận mật khẩu không khớp, vui lòng kiểm tra lại');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        kh_gioitinh: form.kh_gioitinh === '' ? null : form.kh_gioitinh === 'true',
      };
      await registerKh(payload);
      toast.success('Đăng ký tài khoản thành công!');
      navigate(ROUTES.KH_HO_SO, { replace: true });
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75dvh] flex items-center justify-center py-6">
      <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-extrabold text-slate-900">Đăng ký Tài khoản Du khách</h1>
          <p className="text-sm text-slate-500">
            Khám phá hàng trăm khu du lịch sinh thái, đặt lịch trình đa điểm và nhận vé QR tức thì
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Họ và tên *</label>
            <input
              type="text"
              required
              value={form.kh_ten}
              onChange={(e) => setForm((f) => ({ ...f, kh_ten: e.target.value }))}
              placeholder="VD: Nguyễn Minh Khôi"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Số điện thoại đăng nhập *
              </label>
              <input
                type="tel"
                required
                value={form.kh_sdt}
                onChange={(e) => setForm((f) => ({ ...f, kh_sdt: e.target.value }))}
                placeholder="10 chữ số (0xxxxxxxxx)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Email (tùy chọn)</label>
              <input
                type="email"
                value={form.kh_email}
                onChange={(e) => setForm((f) => ({ ...f, kh_email: e.target.value }))}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PasswordField
              label="Mật khẩu *"
              required
              autoComplete="new-password"
              value={form.mat_khau}
              onChange={(e) => setForm((f) => ({ ...f, mat_khau: e.target.value }))}
              placeholder=">= 8 ký tự gồm chữ & số"
            />

            <PasswordField
              label="Xác nhận mật khẩu *"
              required
              autoComplete="new-password"
              value={form.xac_nhan_mat_khau}
              onChange={(e) => setForm((f) => ({ ...f, xac_nhan_mat_khau: e.target.value }))}
              placeholder="Nhập lại mật khẩu"
              error={pwdMismatch ? 'Xác nhận mật khẩu chưa khớp' : ''}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Giới tính</label>
              <select
                value={form.kh_gioitinh}
                onChange={(e) => setForm((f) => ({ ...f, kh_gioitinh: e.target.value }))}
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
                value={form.kh_ngaysinh}
                onChange={(e) => setForm((f) => ({ ...f, kh_ngaysinh: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || pwdMismatch}
            className="touch-target w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-bold shadow transition disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            <span>{submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản ngay'}</span>
          </button>
        </form>

        <div className="text-center text-sm text-slate-600 pt-2 border-t border-slate-100">
          Đã có tài khoản?{' '}
          <Link to={ROUTES.KH_LOGIN} className="font-bold text-brand-700 hover:underline">
            Đăng nhập tại đây
          </Link>
        </div>
      </div>
    </div>
  );
}
