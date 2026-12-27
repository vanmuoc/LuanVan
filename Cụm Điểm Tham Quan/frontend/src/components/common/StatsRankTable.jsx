/** Bảng xếp hạng dùng chung cho Dashboard KDL & Sàn (cuộn ngang trên màn hình hẹp). */
export function StatsRankTable({ title, subtitle, rows = [], columns = [], empty = 'Chưa có dữ liệu.' }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div className="px-4 sm:px-5 pt-4 pb-2">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {rows.length === 0 ? (
        <p className="px-4 sm:px-5 pb-5 text-sm text-slate-500">{empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-y border-slate-100 bg-slate-50/60">
                {columns.map((col) => (
                  <th key={col.key} className={`px-3 sm:px-4 py-2 font-semibold whitespace-nowrap ${col.align === 'right' ? 'text-right' : ''}`}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.ma || row.key || index} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-3 sm:px-4 py-2 align-top ${col.align === 'right' ? 'text-right tabular-nums' : ''}`}>
                      {col.render ? col.render(row, index) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
