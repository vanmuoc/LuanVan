import { ORDER_STATUS_STYLE, orderStatusLabel } from '../../utils/orderStatus';

export function OrderStatusBadge({ status }) {
  const style = ORDER_STATUS_STYLE[status] || 'bg-slate-50 text-slate-600 border-slate-200';
  return <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${style}`}>{orderStatusLabel(status)}</span>;
}
