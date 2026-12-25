import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, Lock, LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ROUTES } from '../../constants/routes';

export default function SanLoginPage() {
  const { loginSan } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ stmdtdl_email: '', mat_khau: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await loginSan(form);
      toast.success('Đăng nhập Quản trị Sàn thành công!');
      navigate(ROUTES.SAN_CAU_HINH, { replace: true });
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-gradient-to-br from-ocean-900 via-ocean-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-ocean-700 text-white flex items-center justify-center mx-auto shadow">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <span className="inline-block px-3 py-0.5 rounded-full text-xs font-bold bg-ocean-50 text-ocean-700">
            QUẢN TRỊ SÀN TMĐT DU LỊCH
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">Đăng nhập Admin Sàn</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Kiểm duyệt sản phẩm, điều hành chiết khấu, đối soát SePay và thống kê toàn sàn
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Email Quản trị viên</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={form.stmdtdl_email}
                onChange={(e) => setForm((f) => ({ ...f, stmdtdl_email: e.target.value }))}
                placeholder="admin@dulichsan.vn"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-ocean-500 focus:outline-none"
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
                placeholder="Nhập mật khẩu quản trị"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-ocean-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="touch-target w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-ocean-700 hover:bg-ocean-800 text-white text-sm font-bold shadow transition disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'Đang xác thực...' : 'Đăng nhập Admin Sàn'}</span>
          </button>
        </form>

        <div className="text-center text-xs sm:text-sm pt-2 border-t border-slate-100">
          <Link to={ROUTES.HOME} className="text-slate-500 hover:text-slate-800">
            ← Quay về Trang khách hàng
          </Link>
        </div>
      </div>
    </div>
  );
}
