import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Phone, Lock, LogIn, Palmtree } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ROUTES } from '../../constants/routes';

export default function KhLoginPage() {
  const { loginKh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ kh_sdt: '', mat_khau: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await loginKh(form);
      toast.success('Đăng nhập thành công!');
      const redirectTo = location.state?.from?.pathname || ROUTES.KH_HO_SO;
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75dvh] flex items-center justify-center py-8">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-700 to-ocean-600 text-white flex items-center justify-center mx-auto shadow">
            <Palmtree className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Đăng nhập Du khách</h1>
          <p className="text-sm text-slate-500">
            Đăng nhập bằng số điện thoại để lập lịch trình, đặt vé QR và xuất trình vé tại cổng
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Số điện thoại</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="tel"
                required
                value={form.kh_sdt}
                onChange={(e) => setForm((f) => ({ ...f, kh_sdt: e.target.value }))}
                placeholder="VD: 0912345678"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Mật khẩu</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                value={form.mat_khau}
                onChange={(e) => setForm((f) => ({ ...f, mat_khau: e.target.value }))}
                placeholder="Nhập mật khẩu của bạn"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="touch-target w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold shadow transition disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
          </button>
        </form>

        <div className="text-center text-sm text-slate-600 pt-2 border-t border-slate-100">
          Chưa có tài khoản?{' '}
          <Link to={ROUTES.KH_REGISTER} className="font-bold text-accent-600 hover:underline">
            Đăng ký tài khoản mới
          </Link>
        </div>
      </div>
    </div>
  );
}
