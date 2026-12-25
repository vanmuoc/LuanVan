import { Link } from 'react-router-dom';
import { ShieldCheck, CheckCircle2, AlertCircle, Landmark, ArrowRight } from 'lucide-react';
import { useSanConfig } from '../../hooks/useSanConfig';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { ROUTES } from '../../constants/routes';

export default function SanOverviewPage() {
  const { san, bankAccounts, loading, error, reload } = useSanConfig();

  if (loading) return <PageSkeleton rows={3} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const defaultBank = bankAccounts.find((b) => b.ttnt_stmdtdl_macdinh && b.da_luu_secret);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Bảng điều khiển Quản trị Sàn
          </h1>
          <p className="text-sm text-slate-500">
            {san?.stmdtdl_ten} · Hotline: {san?.stmdtdl_sdt}
          </p>
        </div>
        <Link
          to={ROUTES.SAN_CAU_HINH}
          className="touch-target inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ocean-700 hover:bg-ocean-800 text-white text-sm font-semibold shadow-sm"
        >
          <span>Hồ sơ &amp; Cấu hình SePay Sàn</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <p className="text-xs font-semibold text-slate-500">Đơn vị vận hành Sàn</p>
          <p className="text-base font-bold text-slate-900 flex items-center gap-1.5 pt-0.5">
            <ShieldCheck className="w-5 h-5 text-ocean-700 shrink-0" />
            <span className="truncate">{san?.stmdtdl_ten}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <p className="text-xs font-semibold text-slate-500">Số tài khoản nhận tiền đã khai báo</p>
          <p className="text-2xl font-extrabold text-slate-900 flex items-center gap-1.5">
            <Landmark className="w-5 h-5 text-ocean-600" />
            <span>{bankAccounts.length} tài khoản</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1">
          <p className="text-xs font-semibold text-slate-500">SePay nhận tất toán phí sàn</p>
          {defaultBank ? (
            <p className="text-sm font-bold text-emerald-700 inline-flex items-center gap-1.5 pt-1">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Hoạt động ({defaultBank.ttnt_stmdtdl_sotaikhoan})</span>
            </p>
          ) : (
            <p className="text-sm font-bold text-amber-700 inline-flex items-center gap-1.5 pt-1">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>Chưa cấu hình TK SePay mặc định</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
