import { QrCode, RefreshCw } from 'lucide-react';
import { useKhTickets } from '../../hooks/useKhTickets';
import { MobileTicketPassCard } from '../../components/kh/MobileTicketPassCard';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ListFooter } from '../../components/common/ListFooter';

const TABS = [
  { value: 'hom_nay', label: 'Hôm nay', empty: 'Hôm nay bạn chưa có vé nào cần xuất trình.' },
  { value: 'sap_di', label: 'Sắp đi', empty: 'Chưa có vé cho chuyến đi sắp tới.' },
  { value: 'da_dung', label: 'Đã dùng', empty: 'Chưa có vé nào đã check-in hoặc quá ngày sử dụng.' },
];

function TicketTabs({ tickets }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {TABS.map((tab) => {
        const count = tickets.counts[tab.value] || 0;
        const active = tickets.nhom === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => tickets.setNhom(tab.value)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              active
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
            <span className={`rounded-full px-1.5 text-[11px] font-bold ${active ? 'bg-white/25' : 'bg-slate-100 text-slate-600'}`}>
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function KhMyTicketsPage() {
  const tickets = useKhTickets();
  const activeTab = TABS.find((tab) => tab.value === tickets.nhom) || TABS[0];
  const list = tickets.filtered;

  return (
    <div className="space-y-4 py-6">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <QrCode className="w-6 h-6 text-brand-700" /> Xuất trình vé điện tử
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Đưa mã QR cho nhân viên Khu du lịch quét tại cổng. Vé chỉ dùng đúng ngày và ca đã đặt.
          </p>
        </div>
        <button
          type="button"
          onClick={() => tickets.reload()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Làm mới
        </button>
      </header>

      <TicketTabs tickets={tickets} />

      {tickets.loading && list.length === 0 ? (
        <PageSkeleton rows={2} />
      ) : tickets.error && list.length === 0 ? (
        <ErrorState message={tickets.error.message} onRetry={tickets.reload} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={QrCode}
          title="Chưa có vé để xuất trình"
          description={activeTab.empty}
        />
      ) : (
        <div className="space-y-3">
          <div className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible xl:grid-cols-3">
            {list.map((ticket) => (
              <div key={ticket.ma_ve} className="w-[86vw] max-w-sm shrink-0 snap-center sm:w-auto sm:max-w-none">
                <MobileTicketPassCard ticket={ticket} />
              </div>
            ))}
          </div>
          {list.length > 1 && (
            <p className="text-center text-xs font-medium text-slate-500 sm:hidden">
              Vuốt ngang để xem từng vé trong đoàn ({list.length} vé đang nạp).
            </p>
          )}
          <ListFooter
            sentinelRef={tickets.sentinelRef}
            page={tickets.page}
            pageSize={tickets.pageSize}
            meta={tickets.meta}
            shown={list.length}
            loadingMore={tickets.loadingMore}
            hasMore={tickets.hasMore}
            error={list.length > 0 ? tickets.error : null}
            onPageSize={tickets.setPageSize}
            onGoto={tickets.goToPage}
            onRetry={tickets.loadMore}
            unit="vé"
          />
        </div>
      )}
    </div>
  );
}
