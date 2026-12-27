import { useState } from 'react';
import { AlertOctagon, Clock3, MessageSquareMore } from 'lucide-react';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { OrderSubIncidentRefunds, OrderSubPaymentBox, OrderSubTicketList } from './OrderSubKdlExtras';
import { WriteReviewModal } from './WriteReviewModal';
import { formatCurrencyVND, formatDateVN, formatDateTimeVN } from '../../utils/formatters';
import { ORDER_STATUS_STYLE, orderStatusLabel } from '../../utils/orderStatus';

function MoneyLine({ label, value, strong = false, negative = false }) {
  const zero = !/[1-9]/.test(String(value ?? ''));
  return (
    <div className={`flex items-center justify-between gap-2 ${strong ? 'text-sm font-extrabold text-slate-900' : 'text-xs'}`}>
      <span className="text-slate-500">{label}</span>
      <span className="tabular-nums font-semibold text-slate-800">{negative && !zero ? '-' : ''}{formatCurrencyVND(value)}</span>
    </div>
  );
}

/** Một đơn con theo KDL trong chi tiết hóa đơn: tiền, QR VietQR, vé điện tử, sự cố & hoàn tiền. */
export function OrderSubKdlCard({ sub, hdToken, onReportIncident, onConfirmRefund, onDisputeRefund }) {
  const badge = ORDER_STATUS_STYLE[sub.trang_thai] || 'bg-slate-50 text-slate-600 border-slate-200';
  const hasOpenIncident = (sub.su_co || []).some((sc) => !sc.da_xu_ly);
  const canReport = Boolean(onReportIncident) && ['DA_THANH_TOAN', 'HOAN_THANH'].includes(sub.trang_thai) && !hasOpenIncident;
  const [reviewOpen, setReviewOpen] = useState(false);
  const canReview = Boolean(hdToken) && sub.trang_thai === 'HOAN_THANH';

  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <EntityNewTabLink type="kdl" slug={sub.kdl_slug} label={sub.kdl_ten} className="text-sm font-bold" />
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge}`}>
            {orderStatusLabel(sub.trang_thai)}
          </span>
          {canReport && (
            <button type="button" onClick={() => onReportIncident(sub)} className="inline-flex items-center gap-1 rounded-lg border border-accent-300 bg-accent-50 px-2.5 py-1 text-[11px] font-bold text-accent-700 hover:bg-accent-100">
              <AlertOctagon className="w-3.5 h-3.5" /> Báo sự cố
            </button>
          )}
          {canReview && (
            <button type="button" onClick={() => setReviewOpen(true)} className="inline-flex items-center gap-1 rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 hover:bg-brand-100">
              <MessageSquareMore className="w-3.5 h-3.5" /> Đánh giá
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1">
        <MoneyLine label="Tổng dịch vụ" value={sub.tong_dich_vu} />
        <MoneyLine label="Tổng điểm tham quan" value={sub.tong_diem_tham_quan} />
        <MoneyLine label="Giảm giá Khu du lịch" value={sub.giam_kdl} negative />
        <MoneyLine label="Giảm giá Sàn phân bổ" value={sub.giam_san} negative />
        <div className="border-t border-dashed border-slate-200 pt-1">
          <MoneyLine label="Khách thanh toán" value={sub.thanh_toan} strong />
        </div>
        <MoneyLine label="KDL thực nhận (sau chiết khấu Sàn)" value={sub.tien_kdl_thuc_nhan} />
      </div>

      <OrderSubPaymentBox sub={sub} />
      <OrderSubTicketList ve={sub.ve} />
      <OrderSubIncidentRefunds sub={sub} onConfirmRefund={onConfirmRefund} onDisputeRefund={onDisputeRefund} />

      {sub.items.length > 0 && (
        <ul className="space-y-1.5">
          {sub.items.map((item) => (
            <li
              key={`${item.loai}:${item.slug}:${item.ngay}:${item.gio}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-2.5 py-1.5 text-xs"
            >
              <span className="min-w-0 text-slate-600">
                <EntityNewTabLink type={item.loai} slug={item.slug} label={item.ten} className="text-xs font-semibold" />
                <span className="text-slate-400"> · {formatDateVN(item.ngay)} {item.gio} · {item.dtv_ten}</span>
              </span>
              <span className="tabular-nums font-semibold text-slate-700">
                {item.soluong} × {formatCurrencyVND(item.dongia)} = {formatCurrencyVND(item.thanhtien)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {sub.lich_su.length > 0 && (
        <ul className="space-y-1 border-t border-slate-100 pt-2">
          {sub.lich_su.map((entry, index) => (
            <li key={`${entry.trang_thai}:${index}`} className="flex items-start gap-1.5 text-[11px] text-slate-500">
              <Clock3 className="mt-0.5 w-3 h-3 shrink-0" />
              <span>
                <span className="font-semibold text-slate-700">{orderStatusLabel(entry.trang_thai)}</span> ·{' '}
                {formatDateTimeVN(entry.thoidiem)}
                {entry.ghichu ? ` · ${entry.ghichu}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}

      {canReview && (
        <WriteReviewModal
          open={reviewOpen}
          onClose={() => setReviewOpen(false)}
          hdToken={hdToken}
          kdlSlug={sub.kdl_slug}
          kdlTen={sub.kdl_ten}
        />
      )}
    </section>
  );
}
