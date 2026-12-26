import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { formatDateVN, formatDateTimeVN } from '../../utils/formatters';

/** Bảng vé của một phần đơn KDL: tick chọn nhiều vé để check-in/hoàn tác trong 1 lượt. */
export function KdlTicketCheckinTable({ tickets, selected = [], onToggle, disabled = false }) {
  if (!tickets?.length) {
    return <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">Phần đơn này chưa có vé điện tử.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200">
      <table className="min-w-full divide-y divide-slate-100 text-xs">
        <thead className="bg-slate-50 text-left font-semibold text-slate-500">
          <tr>
            <th className="px-3 py-2">
              <span className="sr-only">Chọn</span>
            </th>
            <th className="px-3 py-2">Mã vé</th>
            <th className="px-3 py-2">Dịch vụ / Điểm tham quan</th>
            <th className="px-3 py-2">Ngày · Giờ</th>
            <th className="px-3 py-2">Đối tượng</th>
            <th className="px-3 py-2">Khu / Ca</th>
            <th className="px-3 py-2">Trạng thái</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {tickets.map((ticket) => (
            <tr key={ticket.ma_ve} className={ticket.da_checkin ? 'bg-emerald-50/40' : 'hover:bg-slate-50/70'}>
              <td className="px-3 py-2">
                <input
                  type="checkbox"
                  aria-label={`Chọn vé ${ticket.ma_ve}`}
                  className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500"
                  checked={selected.includes(ticket.ma_ve)}
                  disabled={disabled}
                  onChange={() => onToggle?.(ticket.ma_ve)}
                />
              </td>
              <td className="px-3 py-2 font-mono font-bold text-slate-900">{ticket.ma_ve}</td>
              <td className="px-3 py-2">
                <EntityNewTabLink type={ticket.loai} slug={ticket.slug} label={ticket.ten} className="text-xs font-semibold" />
              </td>
              <td className="px-3 py-2 tabular-nums text-slate-600">{formatDateVN(ticket.ngay)} · {ticket.gio}</td>
              <td className="px-3 py-2 text-slate-600">{ticket.dtv_ten}</td>
              <td className="px-3 py-2 text-slate-600">
                {ticket.khu_ten || '—'}
                <span className="block text-[11px] text-slate-400">{ticket.khung_gio}</span>
              </td>
              <td className="px-3 py-2">
                {ticket.da_checkin ? (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                    Đã check-in<br />
                    <span className="font-medium">{formatDateTimeVN(ticket.thoidiem_checkin)}</span>
                  </span>
                ) : (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                    Chưa check-in
                  </span>
                )}
                {ticket.ghichu_checkin && <span className="mt-1 block text-[11px] text-slate-400">{ticket.ghichu_checkin}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
