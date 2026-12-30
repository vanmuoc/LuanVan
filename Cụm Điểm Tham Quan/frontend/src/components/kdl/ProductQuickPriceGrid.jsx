import { Tags } from 'lucide-react';
import { formatCurrencyVND } from '../../utils/formatters';
import { getShiftKey } from '../../utils/kdlProductForm';
import { calcCommissionBreakdown, formatShiftRange } from '../../utils/priceScheduleUtils';

const INPUT =
  'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-brand-500 focus:outline-none';

/** Ma trận nhập giá nhanh [Đối tượng vé × Khung giờ] ngay trên trang tạo/sửa sản phẩm. */
export function ProductQuickPriceGrid({
  dtvList = [],
  selectedShifts = [],
  values = {},
  baseline = {},
  feePct = 0,
  onChange,
}) {
  const feeText = Number(feePct || 0).toFixed(2).replace(/\.00$/, '');

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <Tags className="w-4 h-4 text-brand-700" />
            <span>Bảng giá nhanh</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Nhập <strong>Giá KDL thực nhận (VNĐ)</strong>. Hệ thống tự cộng phí sàn để hiển thị cho khách. Sản phẩm đã duyệt: bấm <strong>Lưu giá ngay</strong> để áp dụng cho khách mà không cần duyệt lại.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold">
          Phí sàn: {feeText}%
        </span>
      </div>

      {selectedShifts.length === 0 ? (
        <p className="text-xs sm:text-sm text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-xl p-3">
          Hãy chọn ít nhất 1 khung giờ phục vụ ở trên để mở bảng nhập giá nhanh.
        </p>
      ) : dtvList.length === 0 ? (
        <p className="text-xs sm:text-sm text-slate-400">Chưa có đối tượng vé nào trên Sàn.</p>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-3 py-2 text-left font-bold whitespace-nowrap">Đối tượng vé</th>
                {selectedShifts.map((kg) => {
                  const sk = kg.shift_key || getShiftKey(kg);
                  return (
                    <th key={sk} className="px-3 py-2 text-left whitespace-nowrap">
                      <p className="font-bold text-slate-800 text-xs">{kg.kgpvkdl_ten || 'Khung giờ mới'}</p>
                      <p className="text-[11px] font-normal text-slate-500">
                        {formatShiftRange(kg.kgpvkdl_batdau, kg.kgpvkdl_ketthuc)}
                      </p>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {dtvList.map((dtv) => (
                <tr key={dtv.dtv_ma} className="border-t border-slate-100">
                  <td className="px-3 py-2.5 font-semibold text-slate-800 align-top whitespace-nowrap text-xs sm:text-sm">
                    {dtv.dtv_ten}
                  </td>
                  {selectedShifts.map((kg) => {
                    const sk = kg.shift_key || getShiftKey(kg);
                    const k = `${dtv.dtv_ma}|${sk}`;
                    const val = values[k] ?? '';
                    const bd = calcCommissionBreakdown(val, feePct);
                    const changed = String(val).trim() !== '' && String(val).trim() !== (baseline[k] ?? '');
                    return (
                      <td key={k} className="px-3 py-2 min-w-[155px] align-top">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={val}
                          onChange={(e) => onChange(k, e.target.value)}
                          placeholder="Giá KDL nhận"
                          className={`${INPUT} ${changed ? 'border-ocean-500 bg-ocean-50/40' : ''}`}
                        />
                        {bd.hasPrice ? (
                          <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                            Khách thấy: <strong className="text-brand-700">{bd.khachTra}</strong>
                            <span className="block text-slate-400">+{bd.phiSan} phí ({bd.feePctText}%)</span>
                          </p>
                        ) : baseline[k] ? (
                          <p className="text-[11px] text-slate-400 mt-1">Hiện tại: {formatCurrencyVND(baseline[k])}</p>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
