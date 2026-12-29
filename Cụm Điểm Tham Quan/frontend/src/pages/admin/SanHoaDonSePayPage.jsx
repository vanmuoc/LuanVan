import { ArrowLeft, FileSpreadsheet, Loader2, RefreshCw, Search, Wallet } from 'lucide-react';
import { useSanInvoiceMonitor } from '../../hooks/useSanInvoiceMonitor';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ListFooter } from '../../components/common/ListFooter';
import { ORDER_STATUS_STYLE, ORDER_STATUS_TABS, orderStatusLabel } from '../../utils/orderStatus';
import { formatCurrencyVND, formatDateTimeVN } from '../../utils/formatters';

const TABS = [
  { value: 'hoa-don', label: 'Hóa đơn toàn sàn', icon: FileSpreadsheet },
  { value: 'sepay', label: 'Nhật ký SePay', icon: Wallet },
];

function StatusBadge({ status }) {
  const style = ORDER_STATUS_STYLE[status] || 'bg-slate-50 text-slate-600 border-slate-200';
  return <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${style}`}>{orderStatusLabel(status)}</span>;
}

const inputCls = 'rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-700 focus:border-brand-500 focus:outline-none';

function InvoiceFilters({ monitor }) {
  const f = monitor.invFilter;
  return (
    <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-2 lg:grid-cols-4">
      <select className={inputCls} value={f.trangthai} onChange={(e) => monitor.updateInvoice({ trangthai: e.target.value })}>
        {ORDER_STATUS_TABS.map((tab) => <option key={tab.value || 'all'} value={tab.value}>{tab.label}</option>)}
      </select>
      <select className={inputCls} value={f.kdl_token} onChange={(e) => monitor.updateInvoice({ kdl_token: e.target.value })}>
        <option value="">Tất cả Khu du lịch</option>
        {monitor.options.map((item) => <option key={item.kdl_slug} value={item.kdl_slug}>{item.kdl_ten}</option>)}
      </select>
      <select className={inputCls} value={f.phi_san} onChange={(e) => monitor.updateInvoice({ phi_san: e.target.value })}>
        <option value="">Phí sàn: tất cả</option>
        <option value="chua">Chưa tất toán phí sàn</option>
        <option value="da">Đã tất toán phí sàn</option>
      </select>
      <select className={inputCls} value={f.tro_gia} onChange={(e) => monitor.updateInvoice({ tro_gia: e.target.value })}>
        <option value="">Trợ giá: tất cả</option>
        <option value="chua">Chưa trả trợ giá</option>
        <option value="da">Đã trả trợ giá</option>
      </select>
      <input type="date" className={inputCls} value={f.tu_ngay} onChange={(e) => monitor.updateInvoice({ tu_ngay: e.target.value })} />
      <input type="date" className={inputCls} value={f.den_ngay} onChange={(e) => monitor.updateInvoice({ den_ngay: e.target.value })} />
      <label className="flex items-center gap-1.5 sm:col-span-2">
        <Search className="w-3.5 h-3.5 text-slate-400" />
        <input className={`${inputCls} w-full`} placeholder="Tìm theo tên lịch trình hoặc khách hàng"
          value={f.q} onChange={(e) => monitor.updateInvoice({ q: e.target.value })} />
      </label>
    </div>
  );
}

function InvoiceTable({ monitor }) {
  if (monitor.loading && monitor.invoices.length === 0) return <PageSkeleton rows={4} />;
  if (monitor.invoices.length === 0) {
    return <EmptyState icon={FileSpreadsheet} title="Chưa có hóa đơn" description="Hóa đơn phát sinh khi Khách hàng đặt đơn từ trang Lịch trình." />;
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200">
      <table className="min-w-full divide-y divide-slate-100 text-xs">
        <thead className="bg-slate-50 text-left font-semibold text-slate-500">
          <tr>
            <th className="px-3 py-2">Lịch trình</th>
            <th className="px-3 py-2">Khách hàng</th>
            <th className="px-3 py-2">Lập lúc</th>
            <th className="px-3 py-2 text-right">Tổng tiền</th>
            <th className="px-3 py-2">KDL đã TT</th>
            <th className="px-3 py-2">Vé / Check-in</th>
            <th className="px-3 py-2">Trạng thái</th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {monitor.invoices.map((row) => (
            <tr key={row.hd_token} className="hover:bg-slate-50/70">
              <td className="px-3 py-2 font-semibold text-slate-800">{row.lt_ten}</td>
              <td className="px-3 py-2 text-slate-600">{row.kh_ten}</td>
              <td className="px-3 py-2 tabular-nums text-slate-500">{formatDateTimeVN(row.thoidiemlap)}</td>
              <td className="px-3 py-2 text-right font-bold tabular-nums text-brand-800">{formatCurrencyVND(row.tong_tien)}</td>
              <td className="px-3 py-2 tabular-nums text-slate-600">{row.so_da_thanh_toan}/{row.so_kdl}</td>
              <td className="px-3 py-2 tabular-nums text-slate-600">{row.ve_da_checkin}/{row.tong_ve}</td>
              <td className="px-3 py-2"><StatusBadge status={row.trang_thai} /></td>
              <td className="px-3 py-2 text-right">
                <button type="button" onClick={() => monitor.openDetail(row.hd_token)}
                  className="rounded-md border border-brand-300 px-2 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-50">Chi tiết</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InvoiceDetail({ monitor }) {
  const d = monitor.detail;
  return (
    <section className="space-y-3">
      <button type="button" onClick={monitor.closeDetail}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
        <ArrowLeft className="w-3.5 h-3.5" /> Danh sách hóa đơn
      </button>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">{d.lt_ten}</h2>
            <p className="text-xs text-slate-500">Khách hàng: <span className="font-semibold text-slate-700">{d.kh_ten}</span>
              {' '}· Lập lúc {formatDateTimeVN(d.thoidiemlap)}</p>
          </div>
          <StatusBadge status={d.trang_thai} />
        </div>
        <p className="mt-2 text-xs text-slate-500">Vé điện tử: <span className="font-semibold text-slate-700">{d.ve_da_checkin}/{d.tong_ve} đã check-in</span>
          {' '}· Tổng thanh toán: <span className="font-bold text-brand-800">{formatCurrencyVND(d.tong_tien)}</span></p>
      </div>
      <div className="space-y-2">
        {d.don_con.map((sub) => (
          <div key={sub.kdl_slug} className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <EntityNewTabLink type="kdl" slug={sub.kdl_slug} label={sub.kdl_ten} className="text-sm font-bold" />
              <StatusBadge status={sub.trang_thai} />
            </div>
            <div className="mt-2 grid gap-1 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
              <span>Mã đối soát: <span className="font-mono font-semibold text-slate-900">{sub.ma_doi_soat}</span></span>
              <span>Khách TT: <span className="font-semibold text-slate-800">{formatCurrencyVND(sub.thanh_toan)}</span></span>
              <span>KDL thực nhận: <span className="font-semibold text-slate-800">{formatCurrencyVND(sub.tien_kdl_thuc_nhan)}</span></span>
              <span>Giảm KDL: {formatCurrencyVND(sub.giam_kdl)}</span>
              <span>Giảm Sàn: {formatCurrencyVND(sub.giam_san)}</span>
              <span>Vé: {sub.ve_da_checkin}/{sub.ve_tong} check-in</span>
              <span>Phí sàn: {sub.da_tat_toan_phi_san ? 'Đã tất toán' : 'Chưa tất toán'}</span>
              <span>Trợ giá: {sub.da_tra_tro_gia ? 'Đã trả' : 'Chưa trả'}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SepayFilters({ monitor }) {
  const f = monitor.sepFilter;
  return (
    <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-2 lg:grid-cols-5">
      <select className={inputCls} value={f.loai} onChange={(e) => monitor.updateSepay({ loai: e.target.value })}>
        <option value="">Mọi loại giao dịch</option>
        <option value="IN">Tiền vào (IN)</option>
        <option value="OUT">Tiền ra (OUT)</option>
      </select>
      <select className={inputCls} value={f.khop} onChange={(e) => monitor.updateSepay({ khop: e.target.value })}>
        <option value="">Khớp: tất cả</option>
        <option value="1">Đã khớp đơn</option>
        <option value="0">Chưa khớp đơn</option>
      </select>
      <input type="date" className={inputCls} value={f.tu_ngay} onChange={(e) => monitor.updateSepay({ tu_ngay: e.target.value })} />
      <input type="date" className={inputCls} value={f.den_ngay} onChange={(e) => monitor.updateSepay({ den_ngay: e.target.value })} />
      <input className={inputCls} placeholder="Nội dung / mã đối soát / tham chiếu"
        value={f.q} onChange={(e) => monitor.updateSepay({ q: e.target.value })} />
    </div>
  );
}

function SepayTable({ monitor }) {
  if (monitor.loading && monitor.sepay.length === 0) return <PageSkeleton rows={4} />;
  if (monitor.sepay.length === 0) {
    return <EmptyState icon={Wallet} title="Chưa có giao dịch SePay" description="Webhook SePay sẽ ghi nhận tiền vào/ra theo từng tài khoản đăng ký." />;
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200">
      <table className="min-w-full divide-y divide-slate-100 text-xs">
        <thead className="bg-slate-50 text-left font-semibold text-slate-500">
          <tr>
            <th className="px-3 py-2">Thời điểm</th>
            <th className="px-3 py-2">SePay ID</th>
            <th className="px-3 py-2">Ngân hàng</th>
            <th className="px-3 py-2">Số tiền</th>
            <th className="px-3 py-2">Mã đối soát</th>
            <th className="px-3 py-2">Nội dung</th>
            <th className="px-3 py-2">Kết quả xử lý</th>
            <th className="px-3 py-2">Khớp</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {monitor.sepay.map((row) => (
            <tr key={row.sepay_id} className="hover:bg-slate-50/70">
              <td className="px-3 py-2 tabular-nums text-slate-500">{formatDateTimeVN(row.thoidiemgiaodich)}</td>
              <td className="px-3 py-2 font-mono text-slate-700">{row.sepay_id}</td>
              <td className="px-3 py-2 text-slate-600">{row.nganhang}<br /><span className="text-[11px] text-slate-400">{row.sotaikhoan}</span></td>
              <td className={`px-3 py-2 text-right font-bold tabular-nums ${row.loai === 'IN' ? 'text-emerald-700' : 'text-rose-700'}`}>
                {row.loai === 'IN' ? '+' : '-'}{formatCurrencyVND(row.sotien)}
              </td>
              <td className="px-3 py-2 font-mono text-slate-800">{row.madoisoat || '—'}</td>
              <td className="px-3 py-2 max-w-[220px] truncate text-slate-600" title={row.noidung || ''}>{row.noidung || '—'}</td>
              <td className="px-3 py-2 text-slate-600">{row.ketqua || '—'}</td>
              <td className="px-3 py-2">
                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${row.dakhop ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}`}>
                  {row.dakhop ? 'Đã khớp' : 'Chưa khớp'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SanHoaDonSePayPage() {
  const monitor = useSanInvoiceMonitor();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Hóa đơn &amp; Nhật ký SePay</h1>
          <p className="text-sm text-slate-600">Theo dõi thanh toán từng Khu du lịch và đối soát tiền vào/ra do SePay bắn về.</p>
        </div>
        <button type="button" onClick={monitor.reload}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <RefreshCw className="w-3.5 h-3.5" /> Làm mới
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((tab) => (
          <button key={tab.value} type="button" onClick={() => monitor.setTab(tab.value)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              monitor.tab === tab.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}>
            <tab.icon className="w-3.5 h-3.5" /> {tab.label}
          </button>
        ))}
      </div>

      {monitor.detailLoading && (
        <p className="flex items-center gap-2 text-xs font-medium text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Đang tải chi tiết…</p>
      )}
      {monitor.detailError && <ErrorState message={monitor.detailError.message} onRetry={monitor.reload} />}
      {monitor.error && monitor.items.length === 0 && <ErrorState message={monitor.error.message} onRetry={monitor.reload} />}

      {monitor.detail ? (
        <InvoiceDetail monitor={monitor} />
      ) : (
        <>
          {monitor.tab === 'hoa-don' ? (
            <>
              <InvoiceFilters monitor={monitor} />
              <InvoiceTable monitor={monitor} />
            </>
          ) : (
            <>
              <SepayFilters monitor={monitor} />
              <SepayTable monitor={monitor} />
            </>
          )}
          {monitor.items.length > 0 && (
            <ListFooter
              sentinelRef={monitor.sentinelRef}
              page={monitor.page}
              pageSize={monitor.pageSize}
              meta={monitor.meta}
              shown={monitor.items.length}
              loadingMore={monitor.loadingMore}
              hasMore={monitor.hasMore}
              error={monitor.items.length > 0 ? monitor.error : null}
              onPageSize={monitor.setPageSize}
              onGoto={monitor.goToPage}
              onRetry={monitor.loadMore}
              unit={monitor.tab === 'hoa-don' ? 'hóa đơn' : 'giao dịch'}
            />
          )}
        </>
      )}
    </div>
  );
}
