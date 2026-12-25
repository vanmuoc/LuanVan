import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Compass,
  MapPin,
  MapPinned,
  QrCode,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePublicHome } from '../../hooks/usePublicHome';
import { KdlCard } from '../../components/kh/KdlCard';
import { ProductCard } from '../../components/kh/ProductCard';
import { KdlClusterMapView } from '../../components/kh/KdlClusterMapView';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { ROUTES } from '../../constants/routes';

function SectionHeader({ icon: Icon, title, description, to, cta }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 inline-flex items-center gap-2">
          <Icon className="w-5 h-5 text-brand-700" />
          {title}
        </h2>
        {description && <p className="text-sm text-slate-600">{description}</p>}
      </div>
      {to && (
        <Link to={to} className="touch-target inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-ocean-700">
          {cta || 'Xem tất cả'}
          <ArrowRight className="w-4 h-4" />
        </Link>
      )}
    </div>
  );
}

export default function KhHomePage() {
  const { khSession } = useAuth();
  const { data, loading, error, reload } = usePublicHome();
  const home = data || { top_kdl: [], popular_dich_vu: [], popular_dtq: [], map_pins: [] };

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
              to={ROUTES.KDL_LIST}
              className="touch-target inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold backdrop-blur transition"
            >
              <Compass className="w-4 h-4" />
              <span>Khám phá toàn sàn</span>
            </Link>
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

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <PageSkeleton rows={6} />
      ) : (
        <>
          <section className="space-y-4">
            <SectionHeader
              icon={MapPin}
              title="Khu du lịch nổi bật"
              description="Điểm đến được du khách đánh giá cao nhất trên Sàn."
              to={ROUTES.KDL_LIST}
            />
            {home.top_kdl.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có khu du lịch nào trên Sàn.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {home.top_kdl.slice(0, 6).map((kdl) => (
                  <KdlCard key={kdl.kdl_ma} kdl={kdl} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <SectionHeader
              icon={Ticket}
              title="Dịch vụ phổ biến"
              description="Chỉ gồm dịch vụ đã được Sàn duyệt."
              to={ROUTES.DICH_VU_LIST}
            />
            {home.popular_dich_vu.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có dịch vụ nào được duyệt.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {home.popular_dich_vu.slice(0, 4).map((dv) => (
                  <ProductCard key={dv.dvkdl_ma} kind="dich-vu" item={dv} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <SectionHeader
              icon={MapPinned}
              title="Điểm tham quan được yêu thích"
              description="Những điểm tham quan được mua nhiều nhất."
              to={ROUTES.DTQ_LIST}
            />
            {home.popular_dtq.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa có điểm tham quan nào được duyệt.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {home.popular_dtq.slice(0, 4).map((dtq) => (
                  <ProductCard key={dtq.dtq_ma} kind="diem-tham-quan" item={dtq} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <SectionHeader
              icon={MapPin}
              title="Bản đồ cụm điểm tham quan"
              description="Chạm vào ghim để mở nhanh trang Khu du lịch ở tab mới."
            />
            <KdlClusterMapView pins={home.map_pins} />
          </section>
        </>
      )}

      {/* Lối tắt kiểm thử nhanh 3 cổng */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-brand-700" />
          <h2 className="text-base sm:text-lg font-bold text-slate-900">Truy cập nhanh 3 Phân hệ</h2>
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
        <p className="text-xs text-slate-500 inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-brand-700" />
          Vé điện tử QR &amp; hoàn tiền có xác nhận minh bạch trên từng đơn.
          <QrCode className="w-4 h-4 text-slate-400" />
        </p>
      </section>
    </div>
  );
}
