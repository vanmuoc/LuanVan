import { formatCurrencyVND, formatDateVN } from '../../utils/formatters';

const field =
  'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';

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
