import { Pencil, Trash2 } from 'lucide-react';

export function CrudTable({ items = [], columns = [], idKey = 'id', onEdit, onDelete, rowActions }) {
  return (
    <div className="overflow-x-auto bg-white border border-slate-200 rounded-2xl">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-3 text-left font-semibold whitespace-nowrap">
                {col.label}
              </th>
            ))}
            <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item[idKey]} className="border-t border-slate-100 hover:bg-slate-50/60">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 align-top text-slate-700">
                  {col.render ? col.render(item) : (item[col.key] ?? '—')}
                </td>
              ))}
              <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                {rowActions?.(item)}
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  className="touch-target p-2 rounded-lg text-brand-700 hover:bg-brand-50"
                  aria-label="Sửa"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  className="touch-target p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                  aria-label="Xóa"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
