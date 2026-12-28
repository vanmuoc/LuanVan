import { useState } from 'react';
import { ArrowLeft, CalendarRange, Loader2, QrCode, ReceiptText, XCircle } from 'lucide-react';
import { useKhOrders } from '../../hooks/useKhOrders';
import { useKhPayees } from '../../hooks/useKhPayees';
import { useKhIncidentActions } from '../../hooks/useKdlRefunds';
import { useToast } from '../../contexts/ToastContext';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { OrderSubKdlCard } from '../../components/kh/OrderSubKdlCard';
import { MultiKdlVietQrPaymentModal } from '../../components/kh/MultiKdlVietQrPaymentModal';
import { CancelOrderModal } from '../../components/kh/CancelOrderModal';
import { ReportIncidentModal } from '../../components/kh/ReportIncidentModal';
import { formatCurrencyVND, formatDateVN, formatDateTimeVN, formatDuration } from '../../utils/formatters';
import { ORDER_STATUS_STYLE, ORDER_STATUS_TABS, orderStatusLabel } from '../../utils/orderStatus';

/** Dòng giảm giá: chỉ thêm dấu "-" khi tiền khác 0 (tiền là chuỗi từ BE, không quy đổi Number). */
const discountText = (value) =>
  /[1-9]/.test(String(value ?? '')) ? `-${formatCurrencyVND(value)}` : formatCurrencyVND(value);

const needsPayment = (sub) =>
  sub.trang_thai === 'CHO_THANH_TOAN' && /[1-9]/.test(String(sub.thanh_toan ?? '')) && Boolean(sub.ngan_hang);

function StatusBadge({ status }) {
  const style = ORDER_STATUS_STYLE[status] || 'bg-slate-50 text-slate-600 border-slate-200';
  return <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${style}`}>{orderStatusLabel(status)}</span>;
}

function OrderCard({ order, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(order.hd_token)}
      className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-brand-300 hover:shadow"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-slate-900">{order.lt_ten}</h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs font-medium text-slate-500 tabular-nums">
            <CalendarRange className="w-3.5 h-3.5" />
            {formatDateVN(order.lt_ngaybatdau)} → {formatDateVN(order.lt_ngayketthuc)}
          </p>
        </div>
        <StatusBadge status={order.trang_thai} />
      </div>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-2 border-t border-slate-100 pt-2.5">
        <span className="text-xs text-slate-500">Lập lúc {formatDateTimeVN(order.thoidiemlap)}</span>
        <span className="text-sm font-extrabold text-brand-800 tabular-nums">
          {formatCurrencyVND(order.tong_tien)}
        </span>
      </div>
    </button>
  );
}

function OrderDetail({ detail, onBack, onPay, onCancel, onReportIncident, onConfirmRefund, onDisputeRefund }) {
  const pendingCount = detail.don_con.filter(needsPayment).length;
  const canPay = pendingCount > 0 && detail.co_the_thanh_toan !== false;
  const canCancel = ['CHO_THANH_TOAN', 'DA_THANH_TOAN'].includes(detail.trang_thai);
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Danh sách đơn hàng
      </button>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">{detail.lt.lt_ten}</h2>
            <p className="mt-0.5 text-xs font-medium text-slate-500 tabular-nums">
              {formatDateVN(detail.lt.lt_ngaybatdau)} → {formatDateVN(detail.lt.lt_ngayketthuc)} · Lập lúc{' '}
              {formatDateTimeVN(detail.thoidiemlap)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={detail.trang_thai} />
            {canCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="w-3.5 h-3.5" /> Hủy đơn
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 grid gap-1.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs sm:grid-cols-2">
          <div className="flex justify-between gap-2"><span className="text-slate-500">Tổng dịch vụ</span><span className="font-semibold tabular-nums">{formatCurrencyVND(detail.tong.tong_dich_vu)}</span></div>
          <div className="flex justify-between gap-2"><span className="text-slate-500">Tổng điểm tham quan</span><span className="font-semibold tabular-nums">{formatCurrencyVND(detail.tong.tong_diem_tham_quan)}</span></div>
          <div className="flex justify-between gap-2"><span className="text-slate-500">Giảm giá Khu du lịch</span><span className="font-semibold tabular-nums">{discountText(detail.tong.giam_kdl)}</span></div>
          <div className="flex justify-between gap-2"><span className="text-slate-500">Giảm giá Sàn</span><span className="font-semibold tabular-nums">{discountText(detail.tong.giam_san)}</span></div>
          <div className="flex justify-between gap-2 sm:col-span-2"><span className="font-semibold text-slate-700">Tổng thanh toán</span><span className="text-sm font-extrabold text-brand-800 tabular-nums">{formatCurrencyVND(detail.tong.thanh_toan)}</span></div>
        </div>

        {detail.ghichu && <p className="mt-2 text-xs text-slate-500">Ghi chú: {detail.ghichu}</p>}
      </section>

      {pendingCount > 0 && canPay && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-3">
          <p className="text-xs font-semibold text-brand-900">
            Còn {pendingCount} Khu du lịch chưa thanh toán. Quét VietQR từng thẻ và hệ thống tự xác nhận khi tiền vào.
            {detail.so_giay_con_lai > 0 && (
              <> Thời gian giữ chỗ còn lại: {formatDuration(detail.so_giay_con_lai)}.</>
            )}
          </p>
          <button
            type="button"
            onClick={onPay}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-800"
          >
            <QrCode className="w-4 h-4" /> Thanh toán VietQR nhiều KDL
          </button>
        </section>
      )}

      {pendingCount > 0 && !canPay && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs font-semibold text-amber-900">
            Đơn đã quá hạn giữ chỗ nên mã QR tạm khóa. Hệ thống đang chờ giao dịch cuối cùng trước khi tự hủy đơn;
            nếu đơn bị hủy, lịch trình vẫn được giữ trong giỏ để bạn đặt lại.
          </p>
        </section>
      )}

      {detail.don_con.map((sub) => (
        <OrderSubKdlCard
          key={sub.kdl_slug}
          sub={sub}
          hdToken={detail.hd_token}
          onReportIncident={onReportIncident}
          onConfirmRefund={onConfirmRefund}
          onDisputeRefund={onDisputeRefund}
        />
      ))}

      {detail.lich_su.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800">Lịch sử trạng thái đơn</h3>
          <ul className="mt-2 space-y-1.5">
            {detail.lich_su.map((entry, index) => (
              <li key={`${entry.trang_thai}:${index}`} className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                <StatusBadge status={entry.trang_thai} />
                <span>{formatDateTimeVN(entry.thoidiem)}</span>
                {entry.ghichu && <span>· {entry.ghichu}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function KhOrdersPage() {
  const orders = useKhOrders();
  const payees = useKhPayees();
  const toast = useToast();
  const incidents = useKhIncidentActions(orders.refreshDetail);
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [incidentSub, setIncidentSub] = useState(null);

  if (orders.detailLoading) {
    return (
      <div className="py-6">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Đang tải chi tiết đơn hàng…
        </div>
      </div>
    );
  }

  if (orders.detail) {
    return (
      <div className="py-6">
        <OrderDetail
          detail={orders.detail}
          onBack={() => { setPayOpen(false); setCancelOpen(false); setIncidentSub(null); orders.closeDetail(); }}
          onPay={() => setPayOpen(true)}
          onCancel={() => setCancelOpen(true)}
          onReportIncident={(sub) => setIncidentSub(sub)}
          onConfirmRefund={async (htToken) => {
            await incidents.confirmRefund(htToken);
            toast.success('Đã xác nhận nhận tiền hoàn');
          }}
          onDisputeRefund={async (htToken, reason) => {
            await incidents.disputeRefund(htToken, reason);
            toast.success('Đã gửi khiếu nại tới Sàn để phân xử');
          }}
        />
        <MultiKdlVietQrPaymentModal
          open={payOpen}
          detail={orders.detail}
          onClose={() => setPayOpen(false)}
          onRefresh={orders.refreshDetail}
          onSimulate={orders.simulateSePay}
        />
        <CancelOrderModal
          open={cancelOpen}
          hdToken={orders.detail.hd_token}
          payees={payees}
          onPreview={orders.cancelPreview}
          onCancel={orders.cancel}
          onClose={() => setCancelOpen(false)}
        />
        <ReportIncidentModal
          open={Boolean(incidentSub)}
          hdToken={orders.detail.hd_token}
          sub={incidentSub}
          payees={payees}
          onClose={() => setIncidentSub(null)}
          onSubmit={async (payload) => {
            await incidents.reportIncident(payload);
            toast.success('Đã gửi yêu cầu xử lý sự cố tới Sàn');
          }}
        />
      </div>
    );
  }

  return (
    <div className="py-6 space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
          <ReceiptText className="w-6 h-6 text-brand-700" /> Đơn hàng của tôi
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Theo dõi trạng thái thanh toán từng Khu du lịch, xem vé điện tử và mã chuyển khoản đối soát.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ORDER_STATUS_TABS.map((tab) => (
          <button
            key={tab.value || 'all'}
            type="button"
            onClick={() => orders.changeStatus(tab.value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              orders.status === tab.value
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {orders.detailError && <ErrorState message={orders.detailError.message} onRetry={orders.reload} />}

      {orders.loading ? (
        <PageSkeleton rows={4} />
      ) : orders.error ? (
        <ErrorState message={orders.error.message} onRetry={orders.reload} />
      ) : orders.items.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Chưa có đơn hàng nào"
          description="Đặt đơn từ trang Lịch trình của bạn để xem hóa đơn, mã đối soát và vé điện tử tại đây."
        />
      ) : (
        <div className="space-y-3">
          {orders.items.map((order) => (
            <OrderCard key={order.hd_token} order={order} onOpen={orders.select} />
          ))}
        </div>
      )}

      {orders.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            disabled={orders.page <= 1}
            onClick={() => orders.setPage(orders.page - 1)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
          >
            Trang trước
          </button>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">
            {orders.page}/{orders.meta.totalPages}
          </span>
          <button
            type="button"
            disabled={orders.page >= orders.meta.totalPages}
            onClick={() => orders.setPage(orders.page + 1)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40"
          >
            Trang sau
          </button>
        </div>
      )}
    </div>
  );
}
