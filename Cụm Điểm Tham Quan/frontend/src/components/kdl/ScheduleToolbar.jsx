import { CalendarPlus, Tags } from 'lucide-react';

/** Thanh chú giải, badge Phí sàn, tab chọn Đối tượng vé & điều hướng dải ngày cho Lịch giá KDL. */
export function ScheduleToolbar({
  ndvTen,
  feePct,
  dtvList,
  selectedDtv,
  onSelectDtv,
  startDate,
  dayCount,
  onChangeWindow,
  onOpenPriceMatrix,
  onOpenStockBatch,
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-7 h-3.5 rounded-full border-[1.5px] border-ocean-500 bg-white inline-block" /> Đang mở bán
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-7 h-3.5 rounded-full border-[1.5px] border-fuchsia-500 bg-pink-50 inline-block" /> Sắp hết / Hết vé
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-7 h-3.5 rounded-full border border-dashed border-slate-300 bg-slate-50 inline-block" /> Chưa đặt giá / Chưa mở vé
          </span>
        </div>
        <span className="px-3.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm font-extrabold">
          Phí sàn ({ndvTen || 'Ngành lá'}): {Number(feePct).toFixed(2).replace(/\.00$/, '')}%
        </span>
      </div>

      <p className="text-center text-xs sm:text-sm italic text-ocean-700 font-medium">
        * Số tiền hiển thị là Giá Khách Hàng Trả (đã gồm phí sàn · Rê chuột để xem Giá KDL nhận &amp; + Phí sàn · Bấm vào ô để đặt giá hoặc mở bán nhanh)
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {dtvList.map((dtv) => (
            <button
              key={dtv.dtv_ma}
              type="button"
              onClick={() => onSelectDtv(dtv.dtv_ma)}
              className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                selectedDtv === dtv.dtv_ma ? 'bg-brand-700 text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {dtv.dtv_ten}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => e.target.value && onChangeWindow(e.target.value, dayCount)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
          />
          {[14, 30].map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => onChangeWindow(startDate, cnt)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${dayCount === cnt ? 'bg-ocean-700 text-white border-ocean-700' : 'bg-white text-slate-600 border-slate-300'}`}
            >
              {cnt} ngày
            </button>
          ))}
          <button type="button" onClick={onOpenPriceMatrix} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-brand-600 text-brand-700 hover:bg-brand-50 text-xs sm:text-sm font-bold">
            <Tags className="w-3.5 h-3.5" /> Đặt ma trận giá
          </button>
          <button type="button" onClick={() => onOpenStockBatch({ dtv_ma: selectedDtv })} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs sm:text-sm font-bold">
            <CalendarPlus className="w-3.5 h-3.5" /> Mở bán dải ngày
          </button>
        </div>
      </div>
    </>
  );
}
