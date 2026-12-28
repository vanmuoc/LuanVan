import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';

export function AddToItineraryLoginPrompt() {
  return (
    <div className="space-y-4 text-sm text-slate-600">
      <p>Vui lòng đăng nhập tài khoản Khách hàng để lưu sản phẩm vào lịch trình chuyến đi.</p>
      <Link
        to={ROUTES.KH_LOGIN}
        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
      >
        Đăng nhập ngay
      </Link>
    </div>
  );
}
