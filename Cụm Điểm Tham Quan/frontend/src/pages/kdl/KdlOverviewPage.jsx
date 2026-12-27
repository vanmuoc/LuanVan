import { Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Landmark, Images, Star, Users, ArrowRight, Wallet, QrCode, ReceiptText } from 'lucide-react';
import { useKdlProfile } from '../../hooks/useKdlProfile';
import { useKdlStats } from '../../hooks/useKdlStats';
import { StatKpiGrid } from '../../components/common/StatKpiGrid';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { formatCurrencyVND } from '../../utils/formatters';
import { ROUTES } from '../../constants/routes';

export default function KdlOverviewPage() {
  const { kdl, images, bankAccounts, loading, error, reload } = useKdlProfile();
  const stats = useKdlStats();

  if (loading) return <PageSkeleton rows={3} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const defaultBank = bankAccounts.find((b) => b.ttnt_kdl_macdinh && b.da_luu_secret);
  const s = stats.data?.kpi;
  const quickKpis = [
    { label: 'Doanh thu ròng 30 ngày', value: s ? formatCurrencyVND(s.tien.thuc_nhan) : '—', icon: Wallet, tone: 'emerald' },
    { label: 'Vé đã check-in', value: s ? `${s.ve.da_checkin}/${s.ve.tong}` : '—', icon: QrCode, tone: 'brand', hint: s ? `Tỷ lệ khách đến ${s.ve.ty_le_checkin}%` : undefined },
    { label: 'Phí sàn chưa tất toán', value: s ? formatCurrencyVND(s.phi_san_chua_tat_toan) : '—', icon: ReceiptText, tone: 'rose' },
    { label: 'Trợ giá Voucher Sàn chờ nhận', value: s ? formatCurrencyVND(s.tro_gia_cho_nhan) : '—', icon: Wallet, tone: 'amber' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Bảng điều khiển Khu du lịch
          </h1>
          {kdl && (
            <div className="text-sm text-slate-600 mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span>Trang hiển thị công khai:</span>
              <EntityNewTabLink type="kdl" slug={kdl.kdl_slug} label={kdl.kdl_ten} />
            </div>
          )}
        </div>
        <Link
          to={ROUTES.KDL_HO_SO}
          className="touch-target inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold shadow-sm"
        >
          <span>Quản lý Hồ sơ &amp; Cấu hình SePay</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Thẻ chỉ số nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <p className="text-xs font-semibold text-slate-500">Điểm đánh giá trung bình</p>
          <p className="text-2xl font-extrabold text-slate-900 inline-flex items-center gap-1.5">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            <span>{kdl?.kdl_danhgia ?? '0.00'} / 5.00</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <p className="text-xs font-semibold text-slate-500">Du khách đang theo dõi</p>
          <p className="text-2xl font-extrabold text-slate-900 inline-flex items-center gap-1.5">
            <Users className="w-5 h-5 text-brand-700" />
            <span>{kdl?.kdl_theodoi ?? 0}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <p className="text-xs font-semibold text-slate-500">Ảnh giới thiệu đã tải</p>
          <p className="text-2xl font-extrabold text-slate-900 inline-flex items-center gap-1.5">
            <Images className="w-5 h-5 text-ocean-600" />
            <span>{images.length} ảnh</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <p className="text-xs font-semibold text-slate-500">Trạng thái nhận tiền SePay</p>
          {defaultBank ? (
            <p className="text-sm font-bold text-emerald-700 inline-flex items-center gap-1.5 pt-1">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Sẵn sàng ({defaultBank.ttnt_kdl_sotaikhoan})</span>
            </p>
          ) : (
            <p className="text-sm font-bold text-amber-700 inline-flex items-center gap-1.5 pt-1">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>Chưa cấu hình TK SePay mặc định</span>
            </p>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">Hiệu quả 30 ngày gần nhất</h2>
          <Link
            to={ROUTES.KDL_THONG_KE}
            className="text-sm font-semibold text-brand-700 hover:underline inline-flex items-center gap-1 shrink-0"
          >
            Xem thống kê chi tiết <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <StatKpiGrid items={quickKpis} />
      </div>

      {!defaultBank && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Landmark className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-900">
                Hoàn tất cấu hình Tài khoản nhận tiền SePay trước khi Gửi duyệt sản phẩm
              </h3>
              <p className="text-xs sm:text-sm text-amber-800 mt-0.5">
                Theo quy định vận hành của Sàn, Khu du lịch cần cấu hình 1 tài khoản ngân hàng mặc định đã lưu Webhook Secret SePay (cùng chính sách phí hủy) trước khi gửi duyệt Dịch vụ &amp; Điểm tham quan.
              </p>
            </div>
          </div>
          <Link
            to={ROUTES.KDL_HO_SO}
            className="touch-target inline-flex items-center justify-center px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold shrink-0"
          >
            Cấu hình SePay ngay
          </Link>
        </div>
      )}
    </div>
  );
}
