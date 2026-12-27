const TONE = {
  brand: 'text-brand-700',
  ocean: 'text-ocean-700',
  emerald: 'text-emerald-700',
  amber: 'text-amber-700',
  rose: 'text-rose-700',
  slate: 'text-slate-900',
};

/** Lưới KPI dùng chung cho Dashboard KDL & Sàn — co giãn tốt từ 320px tới màn hình rộng. */
export function StatKpiGrid({ items = [], columns = 4 }) {
  if (items.length === 0) return null;
  const cols = columns === 3
    ? 'sm:grid-cols-2 xl:grid-cols-3'
    : columns === 2
      ? 'sm:grid-cols-2'
      : 'sm:grid-cols-2 xl:grid-cols-4';

  return (
    <div className={`grid grid-cols-1 ${cols} gap-3 sm:gap-4`}>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-1 min-w-0">
            <p className="text-xs font-semibold text-slate-500 leading-snug">{item.label}</p>
            <p className={`text-xl sm:text-2xl font-extrabold inline-flex items-center gap-1.5 break-words ${TONE[item.tone] || TONE.slate}`}>
              {Icon && <Icon className="w-5 h-5 shrink-0" />}
              <span className="min-w-0">{item.value}</span>
            </p>
            {item.hint && <p className="text-xs text-slate-500 leading-snug">{item.hint}</p>}
          </div>
        );
      })}
    </div>
  );
}
