/** Dải chip lọc danh mục/khu dịch vụ có gắn số lượng tròn học từ ChiTietKhachSan.jsx. */
export function KdlCountChipRow({ label, items = [], activeValue, onSelect, showCounts = false }) {
  if (!items.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      {label && <span className="text-xs font-bold uppercase tracking-wide text-slate-400 mr-1">{label}:</span>}
      {items.map((item) => {
        const active = item.value === activeValue;
        return (
          <button
            key={item.value || '__ALL__'}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(item.value)}
            className={`inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs sm:text-sm font-semibold transition ${
              active
                ? 'border-brand-700 bg-brand-700 text-white shadow-xs'
                : 'border-slate-300 bg-white text-slate-700 hover:border-brand-500 hover:text-brand-700'
            }`}
          >
            <span className="truncate">{item.label}</span>
            {showCounts && Number.isFinite(item.count) && (
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
