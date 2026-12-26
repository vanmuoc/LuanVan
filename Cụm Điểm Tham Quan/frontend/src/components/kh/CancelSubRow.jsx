import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { formatCurrencyVND } from '../../utils/formatters';
import { ORDER_STATUS_STYLE, orderStatusLabel } from '../../utils/orderStatus';

/** Dòng xem trước phí hủy của 1 Khu du lịch trong đơn. */
export function CancelSubRow({ sub }) {
  const style = ORDER_STATUS_STYLE[sub.trang_thai] || 'bg-slate-50 text-slate-600 border-slate-200';
  return (
    <li className="space-y-1 rounded-xl border border-slate-200 p-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <EntityNewTabLink type="kdl" slug={sub.kdl_slug} label={sub.kdl_ten} className="font-bold text-slate-800" />
        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${style}`}>{orderStatusLabel(sub.trang_thai)}</span>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-slate-600 tabular-nums">
        {sub.trang_thai === 'CHO_THANH_TOAN' ? (
          <span>Cần thanh toán: <b className="text-slate-800">{formatCurrencyVND(sub.thanh_toan)}</b></span>
        ) : (
          <span>Đã trả: <b className="text-slate-800">{formatCurrencyVND(sub.thanh_toan)}</b></span>
        )}
        <span>Phí hủy: <b className="text-rose-700">{formatCurrencyVND(sub.phi_huy)}</b></span>
        <span>Hoàn lại: <b className="text-emerald-700">{formatCurrencyVND(sub.tien_hoan)}</b></span>
      </div>
      {sub.phan_tram != null && sub.trang_thai !== 'CHO_THANH_TOAN' && (
        <p className="text-[11px] text-slate-500">
          Chính sách phí hủy {sub.phan_tram}% · còn được hủy trong {sub.thoi_gian_doi} giờ sau thanh toán
        </p>
      )}
      {sub.ly_do.map((text) => (
        <p key={text} className="text-[11px] font-semibold text-rose-600">• {text}</p>
      ))}
    </li>
  );
}
