import { OrderStatusBadge } from './OrderStatusBadge';
import { formatCurrencyVND, formatDateTimeVN } from '../../utils/formatters';

/** Bảng phần đơn đủ điều kiện gom phiếu PTTPS/PTTG (chỉ hiển thị mã đối soát được phép). */
export function SettlementEligibleTable({
  kind,
  rows = [],
  selected = [],
  onToggle,
  onToggleAll,
  disabled = false,
  selectable = true,
}) {
  const isFee = kind === 'PTTPS';
  const allChecked = selectable && rows.length > 0 && rows.every((r) => selected.includes(r.hd_token));

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="bg-slate-50 text-xs font-bold text-slate-600">
          <tr>
            {selectable && (
              <th className="w-10 px-3 py-3 text-left">
                <input
                  type="checkbox"
                  aria-label="Chọn tất cả phần đơn"
                  checked={allChecked}
                  disabled={disabled || !rows.length}
                  onChange={() => onToggleAll?.(allChecked ? [] : rows.map((r) => r.hd_token))}
                  className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500"
                />
              </th>
            )}
            <th className="px-4 py-3 text-left">Phần đơn</th>
            <th className="px-4 py-3 text-left">Khách hàng</th>
            <th className="px-4 py-3 text-left">Trạng thái</th>
            <th className="px-4 py-3 text-right">{isFee ? 'Phí sàn phải trả' : 'Trợ giá Sàn phải trả'}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.hd_token} className="hover:bg-slate-50/60">
              {selectable && (
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    aria-label={`Chọn phần đơn ${row.ma_doi_soat}`}
                    checked={selected.includes(row.hd_token)}
                    disabled={disabled}
                    onChange={() => onToggle?.(row.hd_token)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500"
                  />
                </td>
              )}
              <td className="px-4 py-3">
                <p className="font-bold text-slate-900">{row.lt_ten}</p>
                <p className="text-xs text-slate-500">
                  Mã đối soát: <span className="font-mono font-semibold text-slate-700">{row.ma_doi_soat}</span>
                </p>
                <p className="text-xs text-slate-400">{formatDateTimeVN(row.thoidiem_lap)}</p>
              </td>
              <td className="px-4 py-3 text-xs font-semibold text-slate-700">{row.kh_ten}</td>
              <td className="px-4 py-3"><OrderStatusBadge status={row.trang_thai} /></td>
              <td className="px-4 py-3 text-right">
                <p className="font-extrabold text-brand-800 tabular-nums">
                  {formatCurrencyVND(isFee ? row.phi_san : row.giam_san)}
                </p>
                {isFee && (
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {row.trang_thai === 'DA_HUY'
                      ? `Chiết khấu trên phí hủy ${formatCurrencyVND(row.phi_san)} · Phụ phí ${formatCurrencyVND(row.phu_phi)}`
                      : `DV ${formatCurrencyVND(row.chiet_khau_dv)} · DTQ ${formatCurrencyVND(row.chiet_khau_dtq)}${
                        Number(row.phu_phi) > 0 ? ` · Phụ phí ${formatCurrencyVND(row.phu_phi)}` : ''
                      }`}
                  </p>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
