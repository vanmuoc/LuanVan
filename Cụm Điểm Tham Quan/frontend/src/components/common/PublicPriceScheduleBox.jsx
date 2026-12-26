import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Grid2X2, Ticket } from 'lucide-react';
import {
  buildProductSchedule, buildScheduleDates, calcShiftDurationLabel,
  formatPillPrice, formatShiftRange, todayVnStr,
} from '../../utils/priceScheduleUtils';

function PublicScheduleCell({ cell }) {
  if (cell.state === 'open') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-[1.5px] border-ocean-500 bg-white text-ocean-700 text-xs font-bold">
        <span>{cell.breakdown.pillText}</span>
        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-extrabold">Còn {cell.stock.ton}</span>
      </span>
    );
  }
  if (cell.state === 'low_or_full' && cell.stock) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-[1.5px] border-fuchsia-500 bg-pink-50/60 text-fuchsia-800 text-xs font-bold">
        <span>{cell.breakdown.pillText}</span>
        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-extrabold">{cell.stock.ton <= 0 ? 'Hết vé' : `Còn ${cell.stock.ton}`}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-3 py-1 rounded-full border border-dashed border-slate-300 text-slate-400 text-xs">
      {cell.breakdown.hasPrice ? `${cell.breakdown.pillText} · Chưa mở` : '—'}
    </span>
  );
}

/** Khối tra cứu Ma trận Giá × Khung giờ & Lịch vé trống 14 ngày tới cho trang chi tiết công khai. */
export function PublicPriceScheduleBox({ khungGio = [], bangGia = [], tonNgay = [] }) {
  const [mode, setMode] = useState(() => (tonNgay.length > 0 ? 'schedule' : 'matrix'));
  const dtvList = useMemo(() => {
    const map = new Map();
    for (const row of bangGia) if (row.dtv_ma && !map.has(row.dtv_ma)) map.set(row.dtv_ma, row.dtv_ten || 'Vé tiêu chuẩn');
    return Array.from(map.entries()).map(([dtv_ma, dtv_ten]) => ({ dtv_ma, dtv_ten }));
  }, [bangGia]);

  const [selectedDtv, setSelectedDtv] = useState('');
  useEffect(() => {
    if (dtvList.length > 0 && !dtvList.some((d) => d.dtv_ma === selectedDtv)) setSelectedDtv(dtvList[0].dtv_ma);
  }, [dtvList, selectedDtv]);

  const priceLookup = useMemo(() => new Map(bangGia.map((g) => [`${g.dtv_ma}|${g.kgpvkdl_ma}`, g.gia])), [bangGia]);
  const dates = useMemo(() => buildScheduleDates(todayVnStr(), 14), []);
  const schedule = useMemo(
    () => buildProductSchedule({ dates, shifts: khungGio, dtvMa: selectedDtv, bangGia, tonList: tonNgay, feePct: 0 }),
    [dates, khungGio, selectedDtv, bangGia, tonNgay]
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
          <Ticket className="w-5 h-5 text-brand-700" />
          <span>Bảng giá &amp; Lịch vé theo khung giờ</span>
        </h2>
        {bangGia.length > 0 && (
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            <button type="button" onClick={() => setMode('matrix')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${mode === 'matrix' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
              <Grid2X2 className="w-3.5 h-3.5" /> Ma trận giá
            </button>
            <button type="button" onClick={() => setMode('schedule')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${mode === 'schedule' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
              <CalendarDays className="w-3.5 h-3.5" /> Lịch 14 ngày tới
            </button>
          </div>
        )}
      </div>

      {bangGia.length === 0 || khungGio.length === 0 ? (
        <p className="text-sm text-slate-500">Chưa có mức giá công bố cho các khung giờ phục vụ.</p>
      ) : mode === 'matrix' ? (
        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full min-w-[540px] text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-4 py-3 text-left font-bold border-r border-slate-200">Đối tượng vé</th>
                {khungGio.map((kg) => (
                  <th key={kg.ma} className="px-4 py-2.5 text-center whitespace-nowrap">
                    <p className="font-bold text-slate-900">{formatShiftRange(kg.batdau, kg.ketthuc)}</p>
                    <p className="text-[11px] font-medium text-slate-500">{kg.ten} · {calcShiftDurationLabel(kg.batdau, kg.ketthuc)}</p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dtvList.map((dtv) => (
                <tr key={dtv.dtv_ma} className="border-t border-slate-100 hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-semibold text-slate-800 border-r border-slate-100 whitespace-nowrap">{dtv.dtv_ten}</td>
                  {khungGio.map((kg) => {
                    const raw = priceLookup.get(`${dtv.dtv_ma}|${kg.ma}`);
                    return (
                      <td key={kg.ma} className="px-3 py-2.5 text-center">
                        {raw !== undefined ? (
                          <span className="inline-flex items-center px-3.5 py-1 rounded-full border-[1.5px] border-ocean-500 bg-white text-ocean-700 text-xs sm:text-sm font-extrabold">{formatPillPrice(raw)} đ</span>
                        ) : <span className="text-xs text-slate-400">—</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {dtvList.map((dtv) => (
                <button key={dtv.dtv_ma} type="button" onClick={() => setSelectedDtv(dtv.dtv_ma)} className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition ${selectedDtv === dtv.dtv_ma ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  {dtv.dtv_ten}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500">Đang mở bán hôm nay: <strong className="text-ocean-700">{schedule.summary.openShiftsToday}/{schedule.summary.totalShifts} khung giờ</strong></p>
          </div>

          <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-[420px] overflow-auto">
            <table className="w-full min-w-[620px] text-sm border-collapse">
              <thead className="sticky top-0 bg-slate-50 text-slate-700 border-b border-slate-200 z-10 text-xs">
                <tr>
                  <th className="px-3 py-2.5 text-center w-20">Thứ</th>
                  <th className="px-3 py-2.5 text-center border-r border-slate-200 w-28">Ngày</th>
                  {khungGio.map((kg) => (
                    <th key={kg.ma} className="px-3 py-2 text-center whitespace-nowrap">
                      <p className="font-bold text-slate-800">{formatShiftRange(kg.batdau, kg.ketthuc)}</p>
                      <p className="text-[11px] text-slate-400">{kg.ten} · {calcShiftDurationLabel(kg.batdau, kg.ketthuc)}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schedule.rows.map(({ date, cells }) => (
                  <tr key={date.iso} className={`border-t border-slate-100 ${date.isToday ? 'bg-ocean-50/30' : ''}`}>
                    <td className={`px-3 py-2.5 text-center text-xs ${date.isToday ? 'font-extrabold text-ocean-700' : 'text-slate-600'}`}>{date.weekday}</td>
                    <td className={`px-3 py-2.5 text-center text-xs border-r border-slate-100 whitespace-nowrap ${date.isToday ? 'font-extrabold text-ocean-700' : 'text-slate-700'}`}>{date.dmy}</td>
                    {cells.map((c) => <td key={c.key} className="px-2.5 py-2 text-center"><PublicScheduleCell cell={c} /></td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
