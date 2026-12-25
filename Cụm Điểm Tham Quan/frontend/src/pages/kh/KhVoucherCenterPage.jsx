import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookmarkCheck, BookmarkPlus, LogIn, TicketPercent, TicketX } from 'lucide-react';
import { useKhVouchers } from '../../hooks/useKhVouchers';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { VoucherTicketCard } from '../../components/common/VoucherTicketCard';
import { ROUTES } from '../../constants/routes';

const SECTIONS = [
  { key: 'san', title: 'Voucher toàn sàn', hint: 'Áp dụng cho mọi đơn hàng trên sàn.' },
  { key: 'kdl', title: 'Ưu đãi từ Khu du lịch', hint: 'Do các KDL phát hành riêng cho khách của mình.' },
];

export default function KhVoucherCenterPage() {
  const { data, loading, error, reload, toggleSave, busyKey } = useKhVouchers();
  const { khSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  if (loading) return <PageSkeleton rows={4} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const total = data.san.length + data.kdl.length;

  const handleSave = async (item) => {
    try {
      const res = await toggleSave(item);
      if (res?.needsLogin) {
        toast.info('Vui lòng đăng nhập tài khoản Khách hàng để lưu voucher');
        navigate(ROUTES.KH_LOGIN, { state: { from: location } });
        return;
      }
      toast.success(res?.saved ? 'Đã lưu voucher vào kho của bạn' : 'Đã bỏ lưu voucher');
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  };

  const renderAction = (item) => (
    <button
      type="button"
      onClick={() => handleSave(item)}
      disabled={busyKey === item.voucher_token}
      className={`touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition disabled:opacity-60 ${
        item.da_luu
          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          : 'border-brand-700 bg-brand-700 text-white hover:bg-brand-800'
      }`}
    >
      {item.da_luu ? <BookmarkCheck className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
      <span>{busyKey === item.voucher_token ? 'Đang lưu...' : item.da_luu ? 'Đã lưu' : 'Lưu mã'}</span>
    </button>
  );

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <TicketPercent className="w-6 h-6 text-brand-700" /> Săn Voucher
        </h1>
        <p className="text-sm text-slate-500">
          Lưu mã giảm giá của Sàn và Khu du lịch vào kho cá nhân. Mã chỉ bị trừ lượt khi bạn đặt đơn thành công.
        </p>
      </header>

      {!khSession && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4">
          <p className="text-sm text-brand-800 font-medium">
            Đăng nhập tài khoản Khách hàng để lưu voucher vào kho cá nhân.
          </p>
          <Link
            to={ROUTES.KH_LOGIN}
            state={{ from: location }}
            className="touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold"
          >
            <LogIn className="w-4 h-4" /> Đăng nhập
          </Link>
        </div>
      )}

      {total === 0 ? (
        <EmptyState
          icon={TicketX}
          title="Chưa có voucher nào đang phát hành"
          description="Các ưu đãi mới của Sàn và KDL sẽ xuất hiện tại đây ngay khi được bật."
          action={
            <Link
              to={ROUTES.KDL_LIST}
              className="touch-target inline-flex items-center px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold"
            >
              Khám phá khu du lịch
            </Link>
          }
        />
      ) : (
        SECTIONS.map((section) => {
          const list = data[section.key] || [];
          return (
            <section key={section.key} className="space-y-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {section.title}{' '}
                  <span className="text-sm font-semibold text-slate-400">({list.length})</span>
                </h2>
                <p className="text-xs text-slate-500">{section.hint}</p>
              </div>
              {list.length === 0 ? (
                <p className="text-sm text-slate-500 py-3">Chưa có voucher nào trong mục này.</p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {list.map((item) => (
                    <VoucherTicketCard key={`${section.key}_${item.voucher_token}`} voucher={item}>
                      {renderAction(item)}
                    </VoucherTicketCard>
                  ))}
                </div>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
