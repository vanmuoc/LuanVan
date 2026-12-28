import { Link } from 'react-router-dom';
import { Ticket, TicketPercent, Trash2 } from 'lucide-react';
import { useKhWallet } from '../../hooks/useKhVouchers';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { ListFooter } from '../../components/common/ListFooter';
import { VoucherTicketCard } from '../../components/common/VoucherTicketCard';
import { ROUTES } from '../../constants/routes';

const SECTIONS = [
  { key: 'san', title: 'Voucher toàn sàn' },
  { key: 'kdl', title: 'Ưu đãi từ Khu du lịch' },
];

export default function KhSavedVouchersPage() {
  const wallet = useKhWallet();
  const toast = useToast();
  const lists = { san: wallet.san, kdl: wallet.kdl };
  const total = wallet.san.meta.total + wallet.kdl.meta.total;
  // Chỉ hiện skeleton toàn trang khi cả 2 mục đều chưa có dòng nào (lần tải đầu);
  // khi nhảy trang / đổi số dòng thì từng mục tự hiện skeleton riêng, mục còn lại giữ nguyên.
  const booting = total === 0 && SECTIONS.some(({ key }) => lists[key].loading);
  const firstError = SECTIONS.map(({ key }) => lists[key]).find((list) => list.error);

  const handleRemove = async (item) => {
    try {
      await wallet.remove(item);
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

      {booting ? (
        <PageSkeleton rows={4} />
      ) : total === 0 && firstError ? (
        <ErrorState message={firstError.error.message} onRetry={firstError.reload} />
      ) : total === 0 ? (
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
          const list = lists[section.key];
          const items = list.items;
          return (
            <section key={section.key} className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                {section.title}{' '}
                <span className="text-sm font-semibold text-slate-400">({list.meta.total})</span>
              </h2>

              {list.loading && items.length === 0 ? (
                <PageSkeleton rows={2} />
              ) : list.error && items.length === 0 ? (
                <ErrorState message={list.error.message} onRetry={list.reload} />
              ) : items.length === 0 ? (
                <p className="text-sm text-slate-500 py-2">Chưa lưu voucher nào trong mục này.</p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {items.map((item) => (
                    <VoucherTicketCard key={`${section.key}_${item.voucher_token}`} voucher={item}>
                      <button
                        type="button"
                        onClick={() => handleRemove(item)}
                        disabled={wallet.busyKey === item.voucher_token}
                        className="touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-sm font-semibold hover:bg-rose-100 disabled:opacity-60"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{wallet.busyKey === item.voucher_token ? 'Đang bỏ...' : 'Bỏ lưu'}</span>
                      </button>
                    </VoucherTicketCard>
                  ))}
                </div>
              )}

              {list.meta.total > 0 && (
                <>
                  <div ref={list.sentinelRef} aria-hidden="true" className="h-2" />
                  <ListFooter
                    page={list.page}
                    pageSize={list.pageSize}
                    meta={list.meta}
                    shown={items.length}
                    loadingMore={list.loadingMore}
                    hasMore={list.hasMore}
                    error={items.length > 0 ? list.error : null}
                    onPageSize={list.setPageSize}
                    onGoto={list.goToPage}
                    onRetry={list.loadMore}
                    unit="voucher"
                  />
                </>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
