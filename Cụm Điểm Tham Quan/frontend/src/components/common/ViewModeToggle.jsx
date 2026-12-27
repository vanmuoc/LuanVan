import { LayoutGrid, Table2 } from 'lucide-react';

const OPTIONS = [
  { key: 'table', label: 'Bảng', Icon: Table2 },
  { key: 'card', label: 'Thẻ', Icon: LayoutGrid },
];

/** Công tắc chuyển chế độ xem Bảng ↔ Thẻ, dùng chung cho các trang danh mục. */
export function ViewModeToggle({ value, onChange, label = 'Chế độ xem' }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label={label}>
      {OPTIONS.map(({ key, label: text, Icon }) => {
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            aria-pressed={active}
            title={`Xem dạng ${text.toLowerCase()}`}
            className={`inline-flex touch-target items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              active ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{text}</span>
          </button>
        );
      })}
    </div>
  );
}
