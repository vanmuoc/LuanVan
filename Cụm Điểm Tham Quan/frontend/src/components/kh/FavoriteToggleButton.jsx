import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Heart } from 'lucide-react';
import { useKhInteraction } from '../../hooks/useKhInteraction';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ROUTES } from '../../constants/routes';

const COPY = {
  like: { on: 'Đã thích', off: 'Thích', added: 'Đã thêm vào mục Yêu thích', removed: 'Đã bỏ khỏi mục Yêu thích' },
  follow: { on: 'Đang theo dõi', off: 'Theo dõi', added: 'Đã theo dõi khu du lịch', removed: 'Đã bỏ theo dõi khu du lịch' },
};

/** Nút Thích (DV/DTQ) hoặc Theo dõi (KDL); chưa đăng nhập KH thì đưa sang trang đăng nhập. */
export function FavoriteToggleButton({ type = 'dich-vu', slug, count = 0, mode = 'like', className = '' }) {
  const { active, count: total, busy, toggle } = useKhInteraction(type, slug, count);
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const copy = COPY[mode];
  const Icon = mode === 'follow' ? Bell : Heart;
  const styles = active
    ? mode === 'follow'
      ? 'border-brand-300 bg-brand-50 text-brand-700'
      : 'border-rose-300 bg-rose-50 text-rose-600'
    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50';

  const handleClick = async () => {
    try {
      const result = await toggle();
      if (result?.needsLogin) {
        toast.info('Vui lòng đăng nhập tài khoản Khách hàng để lưu yêu thích');
        navigate(ROUTES.KH_LOGIN, { state: { from: location } });
        return;
      }
      toast.success(active ? copy.removed : copy.added);
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={active}
      className={`touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold transition disabled:opacity-60 ${styles} ${className}`}
    >
      <Icon className="w-4 h-4" fill={active && mode === 'like' ? 'currentColor' : 'none'} />
      <span>{busy ? 'Đang lưu...' : active ? copy.on : copy.off}</span>
      <span className="text-xs font-bold opacity-80">{Number(total || 0).toLocaleString('vi-VN')}</span>
    </button>
  );
}
