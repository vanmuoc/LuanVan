import { Star } from 'lucide-react';

const BAR = ['bg-rose-400', 'bg-orange-400', 'bg-amber-400', 'bg-lime-500', 'bg-emerald-500'];

/** Phân bố đánh giá 1★ → 5★ (dùng chung cho Dashboard KDL & Sàn). */
export function RatingDistributionCard({ phanBo = [], diem = 0, tieuDe = 'Phân bố đánh giá' }) {
  const rows = [...phanBo].sort((a, b) => b.sao - a.sao);
  const tong = rows.reduce((sum, row) => sum + Number(row.so_luong || 0), 0);
  const pct = (value) => (tong > 0 ? Math.round((Number(value) / tong) * 100) : 0);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-bold text-slate-900">{tieuDe}</h3>
        <p className="inline-flex items-center gap-1 text-sm font-extrabold text-slate-900">
          <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
          {Number(diem || 0).toFixed(2)}
          <span className="text-xs font-semibold text-slate-500">/ 5</span>
        </p>
      </div>

      {tong === 0 ? (
        <p className="text-sm text-slate-500">Chưa có đánh giá nào.</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((row) => (
            <li key={row.sao} className="flex items-center gap-2 text-xs">
              <span className="w-8 shrink-0 font-semibold text-slate-600">{row.sao}★</span>
              <span className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <span
                  className={`block h-full rounded-full ${BAR[Number(row.sao) - 1] || 'bg-slate-400'}`}
                  style={{ width: `${pct(row.so_luong)}%` }}
                />
              </span>
              <span className="w-16 shrink-0 text-right text-slate-600 tabular-nums">
                {row.so_luong} ({pct(row.so_luong)}%)
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-slate-500">Tổng {tong} đánh giá (phục vụ KDL + dịch vụ + điểm tham quan).</p>
    </div>
  );
}
