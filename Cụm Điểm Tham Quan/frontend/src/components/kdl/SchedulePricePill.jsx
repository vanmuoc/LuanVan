/** Viên thuốc giá & tồn vé trên từng ô (Ngày × Khung giờ) kèm Tooltip tối màu tách Phí sàn & Thực nhận. */
export function SchedulePricePill({ cell, onClick }) {
  const { date, stock, breakdown, state, tooltipBelow } = cell;

  const pillCls =
    state === 'open'
      ? 'border-[1.5px] border-ocean-500 bg-white text-ocean-700 hover:bg-ocean-50 shadow-xs'
      : state === 'low_or_full'
        ? 'border-[1.5px] border-fuchsia-500 bg-gradient-to-r from-violet-50/80 to-pink-50/80 text-fuchsia-800 hover:from-violet-100/80'
        : state === 'price_only'
          ? 'border border-dashed border-ocean-300 bg-slate-50/70 text-slate-600 hover:border-ocean-500'
          : 'border border-dashed border-slate-300 bg-slate-50/40 text-slate-400 hover:border-brand-500 hover:text-brand-700';

  const posCls = tooltipBelow ? 'top-full mt-2' : 'bottom-full mb-2';

  return (
    <div className="relative group inline-flex justify-center w-full">
      <button
        type="button"
        onClick={() => onClick?.(cell)}
        className={`min-w-[126px] px-3 py-1.5 rounded-full text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-1.5 transition ${pillCls}`}
      >
        {breakdown.hasPrice ? (
          <>
            <span>{breakdown.pillText}</span>
            {date.isToday && state === 'open' && (
              <span className="px-1.5 py-0.5 rounded-full bg-ocean-100 text-ocean-700 text-[10px] font-extrabold leading-none">
                Nay
              </span>
            )}
            {state === 'low_or_full' && stock && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold leading-none">
                {stock.ton <= 0 ? 'Hết' : `Còn ${stock.ton}`}
              </span>
            )}
            {state === 'price_only' && (
              <span className="text-[10px] font-semibold text-amber-700">· Mở vé</span>
            )}
          </>
        ) : (
          <span className="text-xs font-medium">Chưa đặt giá</span>
        )}
      </button>

      {breakdown.hasPrice && (
        <div
          className={`hidden group-hover:block group-focus-within:block absolute ${posCls} left-1/2 -translate-x-1/2 z-30 w-56 rounded-xl bg-slate-900 text-white p-3 shadow-2xl text-xs space-y-1.5 pointer-events-none text-left`}
        >
          <div className="flex items-center justify-between">
            <span className="text-slate-300">KDL thực nhận:</span>
            <span className="font-bold text-white">{breakdown.kdlNhan}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Sàn thu ({breakdown.feePctText}%):</span>
            <span className="font-bold text-amber-400">-{breakdown.phiSan}</span>
          </div>
          <div className="border-t border-slate-700 pt-1.5 flex items-center justify-between">
            <span className="text-slate-200">Khách trả:</span>
            <span className="font-extrabold text-emerald-400">{breakdown.khachTra}</span>
          </div>
          <div className="text-[11px] text-slate-400 pt-0.5 flex items-center justify-between">
            <span>Tồn vé ca này:</span>
            <span className="font-semibold text-slate-200">
              {stock ? `${stock.ton} / ${stock.max} vé` : 'Chưa mở bán ngày này'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
