import { formatCurrencyVND, formatDateVN } from '../../utils/formatters';
import { formatShiftRange } from '../../utils/priceScheduleUtils';

const field =
  'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';

/** Khối tóm tắt vé đã chọn sẵn từ ô lịch (chỉ đọc) cho modal thêm nhanh. */
export function QuickPickSummary({ quick, soluong }) {
  if (!quick) return null;
  const hasGia = quick.donGia !== null && quick.donGia !== undefined;
  const qty = Number(soluong);
  const total = hasGia && Number.isFinite(qty) && qty > 0 ? Number(quick.donGia) * qty : null;
  const shiftName = quick.kg?.ten || '';
  const shiftRange = quick.kg ? formatShiftRange(quick.kg.batdau, quick.kg.ketthuc) : '';
  const rangeInName =
    Boolean(shiftName) &&
    shiftName.includes(String(quick.kg?.batdau || '').slice(0, 5)) &&
    shiftName.includes(String(quick.kg?.ketthuc || '').slice(0, 5));
  const shift = !quick.kg
    ? '—'
    : rangeInName || !shiftRange
      ? shiftName || '—'
      : `${shiftName} (${shiftRange})`;
  const items = [
    { label: 'Đối tượng vé', value: quick.dtvTen || '—' },
    { label: 'Khung giờ phục vụ', value: shift },
    { label: 'Ngày đến dự kiến', value: formatDateVN(quick.ngay) },
    { label: 'Đơn giá / vé', value: hasGia ? formatCurrencyVND(quick.donGia) : '—' },
    { label: 'Còn lại', value: `${quick.conLai} vé` },
    { label: 'Tạm tính', value: total === null ? '—' : formatCurrencyVND(total) },
  ];

  return (
    <section className="rounded-xl border border-brand-200 bg-brand-50/50 p-3.5 space-y-2.5">
      {quick.productName && (
        <p className="text-sm font-bold leading-snug text-slate-900">{quick.productName}</p>
      )}
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
        {items.map((item) => (
          <div key={item.label} className="min-w-0">
            <dt className="text-[11px] font-medium text-slate-500">{item.label}</dt>
            <dd className="text-sm font-semibold text-slate-900 break-words tabular-nums">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Lưới chọn đối tượng vé, khung giờ, ngày, giờ đến, số lượng vé và đơn giá. */
export function ItineraryPickerFields({
  dtvOptions,
  kgpOptions,
  ngayOptions,
  dtvMa,
  setDtvMa,
  kgpMa,
  setKgpMa,
  ngay,
  setNgay,
  gio,
  setGio,
  soluong,
  setSoluong,
  conLai,
  donGia,
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="grid gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Đối tượng vé</label>
        <select className={field} value={dtvMa} onChange={(e) => setDtvMa(e.target.value)}>
          {dtvOptions.length === 0 && <option value="">Chưa có bảng giá</option>}
          {dtvOptions.map((o) => (
            <option key={o.ma} value={o.ma}>{o.ten}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Khung giờ phục vụ</label>
        <select className={field} value={kgpMa} onChange={(e) => setKgpMa(e.target.value)}>
          {kgpOptions.length === 0 && <option value="">Chưa có khung giờ</option>}
          {kgpOptions.map((o) => (
            <option key={o.ma} value={o.ma}>
              {o.ten} ({String(o.batdau).slice(0, 5)}–{String(o.ketthuc).slice(0, 5)})
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Ngày đến dự kiến</label>
        <select className={field} value={ngay} onChange={(e) => setNgay(e.target.value)}>
          {ngayOptions.length === 0 && <option value="">Chưa mở bán ngày nào</option>}
          {ngayOptions.map((o) => (
            <option key={o.ngay} value={o.ngay}>
              {formatDateVN(o.ngay)} — còn {o.con} vé
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Giờ đến (trong ca)</label>
        <input type="time" className={field} value={gio} onChange={(e) => setGio(e.target.value)} required />
      </div>

      <div className="grid gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Số lượng vé</label>
        <input
          type="number"
          min={1}
          max={conLai || 1}
          className={field}
          value={soluong}
          onChange={(e) => setSoluong(e.target.value)}
          required
        />
      </div>

      <div className="grid gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Đơn giá / vé</label>
        <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm font-bold text-brand-800 tabular-nums">
          {donGia === undefined ? '—' : formatCurrencyVND(donGia)}
        </p>
      </div>
    </div>
  );
}
