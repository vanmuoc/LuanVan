import { Link } from 'react-router-dom';
import { Ticket, TicketPercent, Trash2 } from 'lucide-react';
import { useKhWallet } from '../../hooks/useKhVouchers';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { VoucherTicketCard } from '../../components/common/VoucherTicketCard';
import { ROUTES } from '../../constants/routes';

const SECTIONS = [
  { key: 'san', title: 'Voucher toàn sàn' },
  { key: 'kdl', title: 'Ưu đãi từ Khu du lịch' },
];

export default function KhSavedVouchersPage() {
  const { data, loading, error, reload, remove, busyKey } = useKhWallet();
  const toast = useToast();

  if (loading) return <PageSkeleton rows={4} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const total = data.san.length + data.kdl.length;

  const handleRemove = async (item) => {
    try {
      await remove(item);
      toast.success('Đã bỏ lưu voucher khỏi kho');
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Ticket className="w-6 h-6 text-brand-700" /> Kho Voucher đã lưu
        </h1>
        <p className="text-sm text-slate-500">
          Mã hết hạn, hết lượt hoặc bị tắt sẽ tự động được gỡ khỏi kho và gửi thông báo cho bạn.
        </p>
      </header>

      {total === 0 ? (
        <EmptyState
          icon={TicketPercent}
          title="Kho voucher đang trống"
          description="Lưu mã giảm giá của Sàn và KDL để dùng ngay khi đặt đơn."
          action={
            <Link
              to={ROUTES.VOUCHERS}
              className="touch-target inline-flex items-center px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold"
            >
              Săn voucher ngay
            </Link>
          }
        />
      ) : (
        SECTIONS.map((section) => {
          const list = data[section.key] || [];
          return (
            <section key={section.key} className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                {section.title} <span className="text-sm font-semibold text-slate-400">({list.length})</span>
              </h2>
              {list.length === 0 ? (
                <p className="text-sm text-slate-500 py-2">Chưa lưu voucher nào trong mục này.</p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {list.map((item) => (
                    <VoucherTicketCard key={`${section.key}_${item.voucher_token}`} voucher={item}>
                      <button
                        type="button"
                        onClick={() => handleRemove(item)}
                        disabled={busyKey === item.voucher_token}
                        className="touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-sm font-semibold hover:bg-rose-100 disabled:opacity-60"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{busyKey === item.voucher_token ? 'Đang bỏ...' : 'Bỏ lưu'}</span>
                      </button>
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
