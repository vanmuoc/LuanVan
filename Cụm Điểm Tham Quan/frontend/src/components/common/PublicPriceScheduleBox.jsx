import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Grid2X2, Ticket } from 'lucide-react';
import { PublicScheduleTable } from './PublicScheduleTable';
import {
  buildProductSchedule, buildScheduleDates, calcShiftDurationLabel,
  formatPillPrice, formatShiftRange, todayVnStr,
} from '../../utils/priceScheduleUtils';

/** Khối Ma trận Giá & Lịch giá 14 ngày tới cho trang chi tiết công khai. */
export function PublicPriceScheduleBox({ khungGio = [], bangGia = [], tonNgay = [], onPickTicket }) {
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
    <section id="lich-gia-heading" className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Ticket className="w-5 h-5 text-brand-700" />
            <span>Bảng giá &amp; Lịch vé theo khung giờ</span>
          </h2>
          {dates.length > 0 && (
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {dates[0].dmy} → {dates[dates.length - 1].dmy} · {dates.length} ngày tới
            </p>
          )}
        </div>
        {bangGia.length > 0 && (
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            <button type="button" onClick={() => setMode('matrix')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${mode === 'matrix' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
              <Grid2X2 className="w-3.5 h-3.5" /> Ma trận giá
            </button>
            <button type="button" onClick={() => setMode('schedule')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${mode === 'schedule' ? 'bg-white text-brand-700 shadow-xs' : 'text-slate-600'}`}>
              <CalendarDays className="w-3.5 h-3.5" /> Lịch 14 ngày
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
                          onPickTicket ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedDtv(dtv.dtv_ma);
                                setMode('schedule');
                              }}
                              title="Xem lịch 14 ngày và chọn vé"
                              className="inline-flex items-center px-3.5 py-1.5 rounded-xl border border-brand-500/60 bg-brand-50/50 text-brand-800 text-xs sm:text-sm font-extrabold tabular-nums cursor-pointer transition hover:bg-brand-50 hover:ring-2 hover:ring-brand-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                            >
                              {formatPillPrice(raw)} đ
                            </button>
                          ) : (
                            <span className="inline-flex items-center px-3.5 py-1.5 rounded-xl border border-brand-500/60 bg-brand-50/50 text-brand-800 text-xs sm:text-sm font-extrabold tabular-nums">{formatPillPrice(raw)} đ</span>
                          )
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
                <button key={dtv.dtv_ma} type="button" onClick={() => setSelectedDtv(dtv.dtv_ma)} className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition ${selectedDtv === dtv.dtv_ma ? 'bg-brand-700 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  {dtv.dtv_ten}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500">Hôm nay mở bán: <strong className="text-brand-700">{schedule.summary.openShiftsToday}/{schedule.summary.totalShifts} khung giờ</strong></p>
          </div>
          <PublicScheduleTable
            khungGio={khungGio}
            schedule={schedule}
            dtvTen={dtvList.find((d) => d.dtv_ma === selectedDtv)?.dtv_ten || ''}
            onPickCell={
              onPickTicket
                ? (cell, gio) => onPickTicket({
                    dtvMa: selectedDtv,
                    kgpvkdlMa: cell.kgId,
                    ngay: cell.date.iso,
                    gio,
                  })
                : undefined
            }
          />
        </div>
      )}
    </section>
  );
}
