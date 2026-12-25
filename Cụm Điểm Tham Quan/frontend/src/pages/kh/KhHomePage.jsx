import { Link } from 'react-router-dom';
import {
  Compass,
  QrCode,
  MapPin,
  ShieldCheck,
  Building2,
  UserCircle2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ROUTES } from '../../constants/routes';

export default function KhHomePage() {
  const { khSession } = useAuth();

  return (
    <div className="space-y-8">
      {/* Hero Banner chủ đề Du lịch sinh thái & Biển đảo */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-ocean-700 text-white p-6 sm:p-10 lg:p-14 shadow-xl">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-brand-50 text-xs font-bold tracking-wide backdrop-blur">
            <Sparkles className="w-3.5 h-3.5 text-accent-500" />
            SÀN TMĐT DU LỊCH — CỤM ĐIỂM THAM QUAN
          </span>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            Lên lịch trình đa Khu du lịch, thanh toán QR tức thì &amp; xuất trình vé 1 chạm
          </h1>
          <p className="text-sm sm:text-base text-brand-50/90 max-w-reading leading-relaxed">
            Gom nhiều dịch vụ và điểm tham quan vào cùng một chuyến đi, thanh toán VietQR đối soát tự động qua SePay và quét vé điện tử nhanh chóng ngay trên điện thoại tại cổng.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {khSession ? (
              <Link
                to={ROUTES.KH_HO_SO}
                className="touch-target inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-bold shadow-lg transition"
              >
                <UserCircle2 className="w-5 h-5" />
                <span>Hồ sơ &amp; Tài khoản nhận tiền của tôi</span>
              </Link>
            ) : (
              <Link
                to={ROUTES.KH_REGISTER}
                className="touch-target inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-accent-500 hover:bg-accent-600 text-white text-sm font-bold shadow-lg transition"
              >
                <span>Đăng ký Du khách miễn phí</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <Link
              to={ROUTES.KDL_REGISTER}
              className="touch-target inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold backdrop-blur transition"
            >
              <Building2 className="w-4 h-4" />
              <span>Đăng ký Đối tác Khu du lịch</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 3 Thẻ điểm nhấn hệ sinh thái */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2.5 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Bản đồ GPS &amp; Khám phá theo Cụm</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Định vị chính xác Khu du lịch trên bản đồ Leaflet / OpenStreetMap, lọc sâu theo từng Khu dịch vụ và khung giờ phục vụ trong ngày.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2.5 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-ocean-50 text-ocean-700 flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Thanh toán VietQR &amp; Vé điện tử lẻ</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Quét mã QR chuyển thẳng về từng Khu du lịch, SePay tự động kích hoạt đơn và phát hành từng thẻ vé QR riêng lẻ để check-in linh hoạt.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2.5 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Hoàn tiền minh bạch có Xác nhận</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Lưu sẵn tài khoản nhận tiền cá nhân; mọi khoản hoàn tiền đều kèm ảnh biên lai minh chứng và nút xác nhận đã nhận tiền ngay trên ứng dụng.
          </p>
        </div>
      </section>

      {/* Lối tắt kiểm thử nhanh 3 cổng của Chặng 1 */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-brand-700" />
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            Truy cập nhanh 3 Phân hệ đã hoàn thiện ở Chặng 1
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to={khSession ? ROUTES.KH_HO_SO : ROUTES.KH_LOGIN}
            className="rounded-2xl border border-slate-200 hover:border-brand-500 p-4 transition group"
          >
            <p className="text-xs font-bold text-brand-700 uppercase">Phân hệ Khách hàng</p>
            <p className="text-sm font-bold text-slate-900 mt-1 group-hover:text-brand-700">
              Đăng ký, Hồ sơ &amp; TK nhận tiền hoàn →
            </p>
          </Link>
          <Link
            to={ROUTES.KDL_HO_SO}
            className="rounded-2xl border border-slate-200 hover:border-brand-500 p-4 transition group"
          >
            <p className="text-xs font-bold text-brand-700 uppercase">Cổng Đối tác KDL</p>
            <p className="text-sm font-bold text-slate-900 mt-1 group-hover:text-brand-700">
              Hồ sơ, Bản đồ GPS, Media &amp; SePay KDL →
            </p>
          </Link>
          <Link
            to={ROUTES.SAN_CAU_HINH}
            className="rounded-2xl border border-slate-200 hover:border-ocean-500 p-4 transition group"
          >
            <p className="text-xs font-bold text-ocean-700 uppercase">Quản trị Admin Sàn</p>
            <p className="text-sm font-bold text-slate-900 mt-1 group-hover:text-ocean-700">
              Cấu hình Sàn &amp; SePay nhận phí sàn →
            </p>
          </Link>
        </div>
      </section>
    </div>
  );
}
