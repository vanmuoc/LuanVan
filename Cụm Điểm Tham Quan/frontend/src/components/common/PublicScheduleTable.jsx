import { addDaysISO, calcShiftDurationLabel, formatShiftRange } from '../../utils/priceScheduleUtils';

function weekHeaderLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const offset = (dt.getUTCDay() + 6) % 7;
  const mon = addDaysISO(iso, -offset);
  const sun = addDaysISO(mon, 6);
  const fmt = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
  return `TUẦN ${fmt(mon)} – ${fmt(sun)}`;
}

function PublicScheduleCell({ cell }) {
  if (cell.state === 'open') {
    return (
      <div className="min-h-[3.25rem] rounded-xl border border-brand-500/70 bg-brand-50/40 px-2.5 py-1.5 flex flex-col items-center justify-center">
        <span className="text-xs sm:text-sm font-extrabold text-brand-800 tabular-nums">{cell.breakdown.pillText} đ</span>
        <span className="text-[11px] font-semibold text-emerald-700">còn {cell.stock.ton}</span>
      </div>
    );
  }
  if (cell.state === 'low_or_full' && cell.stock) {
    const out = cell.stock.ton <= 0;
    return (
      <div className={`min-h-[3.25rem] rounded-xl border px-2.5 py-1.5 flex flex-col items-center justify-center ${out ? 'border-slate-200 bg-slate-100 text-slate-400' : 'border-accent-500/70 bg-accent-50/60'}`}>
        <span className={`text-xs sm:text-sm font-extrabold tabular-nums ${out ? 'line-through' : 'text-accent-700'}`}>{cell.breakdown.pillText} đ</span>
        <span className={`text-[11px] font-bold ${out ? 'text-slate-400' : 'text-rose-600'}`}>{out ? 'Hết vé' : `còn ${cell.stock.ton}`}</span>
      </div>
    );
  }
  return (
    <div className="min-h-[3.25rem] rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-2 py-1.5 flex flex-col items-center justify-center text-[11px] text-slate-400">
      <span>{cell.breakdown.hasPrice ? `${cell.breakdown.pillText} đ` : '—'}</span>
      {cell.breakdown.hasPrice && <span>Chưa mở bán</span>}
    </div>
  );
}

/** Bảng lịch vé 14 ngày tới có dòng phân cách tuần & nhấn mạnh Hôm nay. */
export function PublicScheduleTable({ khungGio = [], schedule }) {
  let lastWeek = '';
  return (
    <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-[65dvh] overflow-auto">
      <table className="w-full min-w-[640px] text-sm border-collapse">
        <thead className="sticky top-0 bg-slate-50 text-slate-700 border-b border-slate-200 z-10 text-xs">
          <tr>
            <th className="px-3 py-2.5 text-center w-24">Ngày</th>
            <th className="px-3 py-2.5 text-center border-r border-slate-200 w-24">Thứ</th>
            {khungGio.map((kg) => (
              <th key={kg.ma} className="px-3 py-2 text-center whitespace-nowrap">
                <p className="font-bold text-slate-800">{kg.ten}</p>
                <p className="text-[11px] font-medium text-slate-500 tabular-nums">
                  {formatShiftRange(kg.batdau, kg.ketthuc)} · {calcShiftDurationLabel(kg.batdau, kg.ketthuc)}
                </p>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {schedule.rows.map(({ date, cells }) => {
            const wk = weekHeaderLabel(date.iso);
            const showWk = wk !== lastWeek;
            lastWeek = wk;
            return [
              showWk && (
                <tr key={`wk-${wk}`} className="bg-slate-100/90 border-t border-slate-200">
                  <td colSpan={2 + khungGio.length} className="px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-slate-500">{wk}</td>
                </tr>
              ),
              <tr key={date.iso} className={`border-t border-slate-100 ${date.isToday ? 'bg-ocean-50/40' : ''}`}>
                <td className={`px-3 py-2 text-center text-xs tabular-nums whitespace-nowrap ${date.isToday ? 'font-extrabold text-brand-700' : 'font-semibold text-slate-700'}`}>{date.dmy.slice(0, 5)}</td>
                <td className={`px-3 py-2 text-center text-xs border-r border-slate-100 whitespace-nowrap ${date.isToday ? 'font-extrabold text-brand-700' : 'text-slate-600'}`}>{date.weekday}</td>
                {cells.map((c) => <td key={c.key} className="px-2 py-2"><PublicScheduleCell cell={c} /></td>)}
              </tr>,
            ];
          })}
        </tbody>
      </table>
    </div>
  );
}
