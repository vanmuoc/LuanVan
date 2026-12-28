import { useEffect, useState } from 'react';
import { Clock3, QrCode } from 'lucide-react';
import { ItineraryGroupByKdlCard } from './ItineraryGroupByKdlCard';
import { formatCurrencyVND, formatDateVN, formatDuration } from '../../utils/formatters';

/** Thẻ lịch trình đang giữ chỗ: chỉ đọc + đếm ngược + đi tiếp màn thanh toán. */
export function HeldItineraryCard({ lt, busy, onContinuePayment }) {
  const giuCho = lt.giu_cho;
  const [seconds, setSeconds] = useState(Number(giuCho.so_giay_con_lai) || 0);

  useEffect(() => {
    setSeconds(Number(giuCho.so_giay_con_lai) || 0);
  }, [giuCho.so_giay_con_lai, giuCho.hd_token]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="rounded-2xl border border-amber-300 bg-amber-50/40 p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-amber-200/70 pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">{lt.lt_ten}</h2>
            <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
              Đang giữ đơn
            </span>
          </div>
          {lt.lt_mota && <p className="text-sm text-slate-500">{lt.lt_mota}</p>}
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500 tabular-nums">
            <span>
              {lt.lt_ngaybatdau ? formatDateVN(lt.lt_ngaybatdau) : 'Chưa có ngày'}
              {lt.lt_ngayketthuc && lt.lt_ngayketthuc !== lt.lt_ngaybatdau
                ? ` → ${formatDateVN(lt.lt_ngayketthuc)}`
                : ''}
            </span>
            <span>·</span>
            <span>{lt.so_luong} mục</span>
            <span>·</span>
            <span className="font-bold text-brand-800">Tạm tính {formatCurrencyVND(lt.tong_tien)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-extrabold tabular-nums ${
              seconds > 0
                ? 'border-amber-300 bg-white text-amber-800'
                : 'border-slate-300 bg-white text-slate-600'
            }`}
          >
            <Clock3 className="h-4 w-4" />
            {seconds > 0 ? `Còn ${formatDuration(seconds)}` : 'Đang xử lý hết hạn…'}
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => onContinuePayment(lt)}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-50"
          >
            <QrCode className="h-3.5 w-3.5" /> Tiếp tục thanh toán
          </button>
        </div>
      </div>

      <p className="pt-2 text-xs font-medium text-amber-900">
        Lịch trình đang được giữ cho đơn chờ thanh toán nên tạm thời không sửa, nhân bản hay xóa. Hết thời gian giữ chỗ mà
        chưa thanh toán, đơn sẽ tự hủy và lịch trình trở lại bình thường trong giỏ.
      </p>

      <div className="pt-3">
        {lt.so_luong === 0 ? (
          <p className="rounded-xl border border-dashed border-amber-300 bg-white px-3 py-6 text-center text-sm text-slate-500">
            Lịch trình đang trống.
          </p>
        ) : (
          <ItineraryGroupByKdlCard chiTiet={lt.chi_tiet} busy readOnly />
        )}
      </div>
    </section>
  );
}
