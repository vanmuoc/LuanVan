import { useEffect, useState } from 'react';
import { CalendarPlus, Check, Tags } from 'lucide-react';

/** Thanh chú giải, chỉnh nhanh Số vé tối đa, tab chọn Đối tượng vé & điều hướng dải ngày cho Lịch giá KDL. */
export function ScheduleToolbar({
  ndvTen,
  feePct,
  maxTickets,
  onUpdateMax,
  dtvList,
  selectedDtv,
  onSelectDtv,
  startDate,
  dayCount,
  onChangeWindow,
  onOpenPriceMatrix,
  onOpenStockBatch,
}) {
  const [maxInput, setMaxInput] = useState('');
  const [savingMax, setSavingMax] = useState(false);

  useEffect(() => {
    setMaxInput(maxTickets != null ? String(maxTickets) : '');
  }, [maxTickets]);

  const cleanMax = String(maxInput ?? '').trim();
  const maxChanged = /^\d+$/.test(cleanMax) && Number(cleanMax) >= 1 && Number(cleanMax) !== Number(maxTickets);

  const handleSaveMax = async (e) => {
    e.preventDefault();
    if (!maxChanged || !onUpdateMax) return;
    setSavingMax(true);
    try {
      await onUpdateMax(Number(cleanMax));
    } finally {
      setSavingMax(false);
    }
  };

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
            <span className="w-7 h-3.5 rounded-full border border-dashed border-slate-300 bg-slate-50 inline-block" /> Chưa đặt giá
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onUpdateMax && (
            <form onSubmit={handleSaveMax} className="inline-flex items-center gap-1.5 rounded-full bg-ocean-50 border border-ocean-200 px-3 py-1 text-xs">
              <span className="font-bold text-ocean-800">Tối đa/ca:</span>
              <input
                type="number"
                min="1"
                value={maxInput}
                onChange={(e) => setMaxInput(e.target.value)}
                aria-label="Số vé tối đa mỗi ca"
                className="w-16 px-2 py-0.5 rounded-lg border border-ocean-300 bg-white text-xs font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-ocean-500"
              />
              {maxChanged && (
                <button
                  type="submit"
                  disabled={savingMax}
                  title="Cập nhật tồn từ thời điểm hiện tại về sau bằng mức tối đa mới (giữ nguyên tồn cũ)"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-ocean-700 hover:bg-ocean-800 text-white font-bold disabled:opacity-60"
                >
                  <Check className="w-3 h-3" /> {savingMax ? 'Lưu...' : 'Áp dụng'}
                </button>
              )}
            </form>
          )}
          <span className="px-3.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm font-extrabold">
            Phí sàn ({ndvTen || 'Ngành lá'}): {Number(feePct).toFixed(2).replace(/\.00$/, '')}%
          </span>
        </div>
      </div>

      <p className="text-center text-xs sm:text-sm italic text-ocean-700 font-medium">
        * Tồn mặc định luôn bằng Số vé tối đa · Sửa Tối đa/ca sẽ cập nhật tồn từ hiện tại về sau, giữ nguyên tồn cũ · Bấm ô để chỉnh tồn ngày lẻ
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
            <CalendarPlus className="w-3.5 h-3.5" /> Chỉnh tồn ngày lẻ
          </button>
        </div>
      </div>
    </>
  );
}
