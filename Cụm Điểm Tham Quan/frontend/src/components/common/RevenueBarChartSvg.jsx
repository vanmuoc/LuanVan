import { formatCurrencyVND } from '../../utils/formatters';

const W = 720;
const H = 236;
const PAD = { t: 16, r: 12, b: 30, l: 12 };
const INNER_W = W - PAD.l - PAD.r;
const INNER_H = H - PAD.t - PAD.b;

const compact = (value) => new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(value || 0));

/**
 * Biểu đồ cột SVG thuần (không thư viện) cho GMV / Hoa hồng / Phí sàn theo kỳ.
 * `series` = [{ key: 'gmv', label: 'GMV', color: '#0e7490' }, ...]
 */
export function RevenueBarChartSvg({ data = [], series = [{ key: 'gmv', label: 'GMV', color: '#0e7490' }] }) {
  if (data.length === 0) {
    return <p className="text-sm text-slate-500 py-8 text-center">Chưa có dữ liệu trong khoảng thời gian này.</p>;
  }

  const max = Math.max(1, ...data.flatMap((row) => series.map((s) => Number(row[s.key] || 0))));
  const groupW = INNER_W / data.length;
  const barW = Math.max(3, Math.min(30, (groupW * 0.68) / series.length));
  const step = Math.max(1, Math.ceil(data.length / 10));

  return (
    <div className="w-full overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 mb-2">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Biểu đồ doanh thu theo thời gian">
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = PAD.t + INNER_H * (1 - ratio);
          return (
            <g key={ratio}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text x={PAD.l} y={y - 4} fontSize="10" fill="#94a3b8">{compact(max * ratio)}</text>
            </g>
          );
        })}
        {data.map((row, i) => {
          const groupX = PAD.l + groupW * i;
          const startX = groupX + (groupW - barW * series.length) / 2;
          return (
            <g key={`${row.ky}-${i}`}>
              {series.map((s, si) => {
                const value = Number(row[s.key] || 0);
                const h = Math.max(0, (value / max) * INNER_H);
                return (
                  <rect
                    key={s.key}
                    x={startX + si * barW}
                    y={PAD.t + INNER_H - h}
                    width={Math.max(1, barW - 1.5)}
                    height={h}
                    rx="2"
                    fill={s.color}
                    opacity={value > 0 ? 0.92 : 0.25}
                  >
                    <title>{`${row.nhan} · ${s.label}: ${formatCurrencyVND(value)}`}</title>
                  </rect>
                );
              })}
              {i % step === 0 && (
                <text x={groupX + groupW / 2} y={H - 10} fontSize="10" fill="#64748b" textAnchor="middle">
                  {row.nhan}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
