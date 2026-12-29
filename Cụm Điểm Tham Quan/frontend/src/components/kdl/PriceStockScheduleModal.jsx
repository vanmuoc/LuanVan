import { useEffect, useMemo, useState } from 'react';
import { CenterModal } from '../common/CenterModal';
import { SchedulePricePill } from './SchedulePricePill';
import { ScheduleToolbar } from './ScheduleToolbar';
import {
  buildProductSchedule,
  buildScheduleDates,
  calcShiftDurationLabel,
  formatShiftRange,
} from '../../utils/priceScheduleUtils';

/** Bảng Lịch giá & Tồn vé trực quan theo khung giờ (Mẫu 2) cho Dịch vụ & Điểm tham quan KDL. */
export function PriceStockScheduleModal({
  open,
  detail,
  options,
  startDate,
  dayCount,
  tonList,
  tonLoading,
  onClose,
  onChangeWindow,
  onOpenPriceMatrix,
  onOpenStockBatch,
  onUpdateMax,
}) {
  const dtvList = options?.dtv || [];
  const [selectedDtv, setSelectedDtv] = useState('');

  useEffect(() => {
    if (open && dtvList.length > 0 && !dtvList.some((d) => d.dtv_ma === selectedDtv)) {
      setSelectedDtv(dtvList[0].dtv_ma);
    }
  }, [open, dtvList, selectedDtv]);

  const kgIds = detail?.kgpvkdl_ma || [];
  const shifts = useMemo(
    () => (options?.khung_gio || []).filter((x) => kgIds.includes(x.kgpvkdl_ma)),
    [options, kgIds.join('|')]
  );
  const feePct = useMemo(() => {
    const found = (options?.nganh || []).find((n) => n.ndv_ma === detail?.ndv_ma);
    return found?.pcks_phantram_hien_hanh ?? 0;
  }, [options, detail?.ndv_ma]);

  const dates = useMemo(() => buildScheduleDates(startDate, dayCount), [startDate, dayCount]);
  const schedule = useMemo(
    () => buildProductSchedule({ dates, shifts, dtvMa: selectedDtv, bangGia: detail?.bang_gia || [], tonList, feePct }),
    [dates, shifts, selectedDtv, detail?.bang_gia, tonList, feePct]
  );

  const productName = detail?.dvkdl_ten || detail?.dtq_ten || 'Sản phẩm';
  const maxTickets = detail?.dvkdl_sovetoidatrongngay ?? detail?.dtq_sovetoidatrongngay ?? null;
  const dtvName = dtvList.find((d) => d.dtv_ma === selectedDtv)?.dtv_ten || '';

  const handleCellClick = (cell) => {
    if (!cell.breakdown.hasPrice) return onOpenPriceMatrix?.();
    onOpenStockBatch?.({ dtv_ma: selectedDtv, kgpvkdl_ma: cell.kgId, ngay: cell.date.iso, ton: cell.stock?.ton });
  };

  return (
    <CenterModal open={open} title="Lịch giá & Tồn vé theo khung giờ" onClose={onClose} maxWidth="max-w-6xl">
      <div className="space-y-4">
        <ScheduleToolbar
          ndvTen={detail?.ndv_ten}
          feePct={feePct}
          maxTickets={maxTickets}
          onUpdateMax={onUpdateMax}
          dtvList={dtvList}
          selectedDtv={selectedDtv}
          onSelectDtv={setSelectedDtv}
          startDate={startDate}
          dayCount={dayCount}
          onChangeWindow={onChangeWindow}
          onOpenPriceMatrix={onOpenPriceMatrix}
          onOpenStockBatch={onOpenStockBatch}
        />

        <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
          <div className="max-h-[46dvh] overflow-auto">
            <table className="w-full min-w-[680px] text-sm border-collapse">
              <thead className="sticky top-0 z-20">
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-xs sm:text-sm">
                  <th colSpan={2} className="px-4 py-2.5 font-semibold text-center border-r border-slate-200 w-44">Sản phẩm / Đối tượng</th>
                  <th colSpan={Math.max(1, shifts.length)} className="px-4 py-2.5 font-bold text-slate-900 text-center">
                    {productName} {dtvName ? `· (${dtvName})` : ''}
                  </th>
                </tr>
                <tr className="bg-white text-slate-600 border-b border-slate-200 text-xs">
                  <th className="px-3 py-2.5 font-semibold text-center w-20">Thứ</th>
                  <th className="px-3 py-2.5 font-semibold text-center border-r border-slate-200 w-28">Ngày</th>
                  {shifts.map((kg) => (
                    <th key={kg.kgpvkdl_ma} className="px-3 py-2.5 text-center whitespace-nowrap">
                      <p className="font-bold text-slate-800">{formatShiftRange(kg.kgpvkdl_batdau, kg.kgpvkdl_ketthuc)}</p>
                      <p className="text-[11px] font-medium text-slate-400">{kg.kgpvkdl_ten} · {calcShiftDurationLabel(kg.kgpvkdl_batdau, kg.kgpvkdl_ketthuc)}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tonLoading ? (
                  <tr><td colSpan={2 + shifts.length} className="py-10 text-center text-slate-400">Đang nạp lịch giá &amp; tồn vé...</td></tr>
                ) : shifts.length === 0 ? (
                  <tr><td colSpan={3} className="py-10 text-center text-slate-400">Sản phẩm chưa gán khung giờ phục vụ đang hoạt động.</td></tr>
                ) : (
                  schedule.rows.map(({ date, cells }) => (
                    <tr key={date.iso} className={`border-t border-slate-100 ${date.isToday ? 'bg-ocean-50/30' : 'hover:bg-slate-50/60'}`}>
                      <td className={`px-3 py-2.5 text-center text-xs sm:text-sm ${date.isToday ? 'font-extrabold text-ocean-700' : 'text-slate-600'}`}>{date.weekday}</td>
                      <td className={`px-3 py-2.5 text-center text-xs sm:text-sm border-r border-slate-100 whitespace-nowrap ${date.isToday ? 'font-extrabold text-ocean-700' : 'text-slate-700'}`}>{date.dmy}</td>
                      {cells.map((cell) => (
                        <td key={cell.key} className="px-2.5 py-2 text-center">
                          <SchedulePricePill cell={cell} onClick={handleCellClick} />
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-500">
            Đã thiết lập giá cho đối tượng này: <strong className="text-slate-800">{schedule.summary.pricedShifts}/{schedule.summary.totalShifts} khung giờ</strong>
          </span>
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs text-sm">
            Đang mở bán hôm nay <strong className="text-base font-extrabold text-ocean-700 ml-1">{schedule.summary.openShiftsToday}/{schedule.summary.totalShifts} khung giờ</strong>
          </div>
        </div>
      </div>
    </CenterModal>
  );
}
