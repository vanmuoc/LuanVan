import { QrCode, Search } from 'lucide-react';
import { OrderStatusBadge } from '../common/OrderStatusBadge';
import { EmptyState, ErrorState } from '../common/EmptyState';
import { PageSkeleton } from '../common/PageSkeleton';
import { ListFooter } from '../common/ListFooter';
import { ORDER_STATUS_TABS } from '../../utils/orderStatus';
import { formatCurrencyVND, formatDateVN, formatDateTimeVN } from '../../utils/formatters';

const inputCls = 'rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-700 focus:border-brand-500 focus:outline-none';

function Filters({ orders }) {
  const f = orders.filters;
  return (
    <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-2 lg:grid-cols-4">
      <select className={inputCls} value={f.trangthai} onChange={(e) => orders.updateFilter({ trangthai: e.target.value })}>
        {ORDER_STATUS_TABS.map((tab) => <option key={tab.value || 'all'} value={tab.value}>{tab.label}</option>)}
      </select>
      <input type="date" className={inputCls} value={f.tu_ngay} onChange={(e) => orders.updateFilter({ tu_ngay: e.target.value })} />
      <input type="date" className={inputCls} value={f.den_ngay} onChange={(e) => orders.updateFilter({ den_ngay: e.target.value })} />
      <label className="flex items-center gap-1.5">
        <Search className="w-3.5 h-3.5 text-slate-400" />
        <input className={`${inputCls} w-full`} placeholder="Tên khách, lịch trình, mã đối soát"
          value={f.q} onChange={(e) => orders.updateFilter({ q: e.target.value })} />
      </label>
    </div>
  );
}

function OrderTable({ orders, onOpen }) {
  if (orders.loading && orders.items.length === 0) return <PageSkeleton rows={4} />;
  if (orders.items.length === 0) {
    return <EmptyState icon={QrCode} title="Chưa có đơn hàng" description="Đơn hàng xuất hiện khi khách đặt và thanh toán dịch vụ của Khu du lịch." />;
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200">
      <table className="min-w-full divide-y divide-slate-100 text-xs">
        <thead className="bg-slate-50 text-left font-semibold text-slate-500">
          <tr>
            <th className="px-3 py-2">Khách hàng</th>
            <th className="px-3 py-2">Lịch trình</th>
            <th className="px-3 py-2">Lập lúc</th>
            <th className="px-3 py-2 text-right">Khách thanh toán</th>
            <th className="px-3 py-2">Vé / Check-in</th>
            <th className="px-3 py-2">Trạng thái</th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {orders.items.map((row) => (
            <tr key={row.hd_token} className="hover:bg-slate-50/70">
              <td className="px-3 py-2">
                <span className="font-semibold text-slate-800">{row.kh_ten}</span>
                <span className="block text-[11px] tabular-nums text-slate-400">{row.kh_sdt}</span>
              </td>
              <td className="px-3 py-2 text-slate-600">
                {row.lt_ten}
                <span className="block text-[11px] tabular-nums text-slate-400">
                  {formatDateVN(row.lt_ngaybatdau)} → {formatDateVN(row.lt_ngayketthuc)}
                </span>
              </td>
              <td className="px-3 py-2 tabular-nums text-slate-500">{formatDateTimeVN(row.thoidiemlap)}</td>
              <td className="px-3 py-2 text-right font-bold tabular-nums text-brand-800">{formatCurrencyVND(row.tong.thanh_toan)}</td>
              <td className="px-3 py-2 tabular-nums text-slate-600">{row.ve_da_checkin}/{row.ve_tong}</td>
              <td className="px-3 py-2"><OrderStatusBadge status={row.trang_thai} /></td>
              <td className="px-3 py-2 text-right">
                <button type="button" onClick={() => onOpen(row.hd_token)}
                  className="rounded-md border border-brand-300 px-2 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-50">
                  Check-in vé
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Khối danh sách phần đơn thuộc KDL: bộ lọc trạng thái/ngày/từ khóa + bảng + cuộn-tải & phân trang. */
export function KdlOrderListSection({ orders, onOpen }) {
  return (
    <section className="space-y-3">
      <Filters orders={orders} />
      {orders.error && orders.items.length === 0 && <ErrorState message={orders.error.message} onRetry={orders.reload} />}
      <OrderTable orders={orders} onOpen={onOpen} />
      {orders.items.length > 0 && (
        <ListFooter
          sentinelRef={orders.sentinelRef}
          page={orders.page}
          pageSize={orders.pageSize}
          meta={orders.meta}
          shown={orders.items.length}
          loadingMore={orders.loadingMore}
          hasMore={orders.hasMore}
          error={orders.items.length > 0 ? orders.error : null}
          onPageSize={orders.setPageSize}
          onGoto={orders.goToPage}
          onRetry={orders.loadMore}
          unit="đơn"
        />
      )}
    </section>
  );
}
