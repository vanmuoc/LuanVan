import { CornerDownRight, Eye, Network, Pencil, Trash2 } from 'lucide-react';
import { formatShortDateVN, resolveMediaUrl } from '../../utils/formatters';

const ACT_BTN = 'p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition';

function NodeIcon({ icon, alt }) {
  if (!icon) return <Network className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />;
  const str = String(icon).trim();
  if (/^(https?:\/\/|\/uploads\/|\/)/i.test(str)) {
    return <img src={resolveMediaUrl(str)} alt={alt} loading="lazy" className="w-7 h-7 rounded-md object-cover border border-slate-200 shrink-0" />;
  }
  return <span className="text-base leading-none shrink-0">{str.slice(0, 4)}</span>;
}

/** Bảng ma trận ngành dịch vụ đa cấp (rowSpan/colSpan) kèm cột Phí Chiết Khấu Sàn bên phải. */
export function NganhMatrixTable({ matrix, asOf, onAddChild, onEdit, onDelete, onDiscount }) {
  const { headers, rows } = matrix;
  const tuongLai = Boolean(asOf) && Date.parse(asOf) > Date.now();
  const feeCls = !asOf ? 'text-emerald-600' : tuongLai ? 'text-amber-600' : 'text-sky-700';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="text-white text-xs sm:text-sm font-bold">
              {headers.map((label, idx) => (
                <th key={label} className={`bg-[#1b365d] px-4 py-3.5 text-center border-r border-white/10 ${idx === 0 ? 'w-52' : ''}`}>
                  {label}
                </th>
              ))}
              <th className="bg-accent-600 px-4 py-3 text-center w-44 whitespace-nowrap">
                <span className="block">Phí Chiết Khấu</span>
                <span className="block text-[10px] font-semibold text-white/80">
                  {asOf ? `tại ${formatShortDateVN(asOf)}` : 'đang áp dụng'}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const pct = row.leaf.pcks_phantram_hien_hanh;
              const hasFee = pct !== null && pct !== undefined;
              const sap = row.leaf.pcks_phantram_sap_ap_dung;
              return (
                <tr key={row.key} className="border-t border-slate-200/80">
                  {row.cells.map(({ node, depth, rowSpan, colSpan, isLeaf }) => (
                    <td
                      key={node.ndv_ma}
                      rowSpan={rowSpan}
                      colSpan={colSpan}
                      title={node.ndv_mota || undefined}
                      className="group align-top px-4 py-3.5 border-r border-slate-200/80 hover:bg-slate-50/80 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <NodeIcon icon={node.ndv_icon} alt={node.ndv_ten} />
                          <div className="min-w-0">
                            <p className={`leading-snug ${depth === 0 ? 'font-bold text-ocean-700' : 'font-medium text-slate-800'}`}>
                              {node.ndv_ten}
                            </p>
                            {node.ndv_mota && <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{node.ndv_mota}</p>}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          {isLeaf && (
                            <button type="button" onClick={() => onDiscount(node)} className={ACT_BTN} title="Xem lịch sử & đặt % phí chiết khấu">
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button type="button" onClick={() => onAddChild(node)} className={ACT_BTN} title="Thêm ngành con trực thuộc">
                            <CornerDownRight className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => onEdit(node)} className={ACT_BTN} title="Chỉnh sửa thông tin ngành">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => onDelete(node)} className={`${ACT_BTN} hover:text-rose-600 hover:bg-rose-50`} title="Xóa ngành dịch vụ">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </td>
                  ))}
                  <td className="align-middle text-center px-3 py-3 bg-slate-50/40">
                    {!row.isRealLeaf ? (
                      <span className="text-xs text-slate-400">—</span>
                    ) : asOf && !hasFee ? (
                      <span className="inline-flex px-2 py-0.5 rounded-full border border-dashed border-slate-300 bg-white text-slate-500 text-[11px] font-semibold">
                        Chưa có phí tại mốc này
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDiscount(row.leaf)}
                        title={asOf ? 'Xem lịch sử mốc phí (đang ở chế độ xem theo thời điểm)' : 'Bấm để cập nhật mốc % phí chiết khấu mới & xem lịch sử'}
                        className="w-full py-1.5 px-2 rounded-xl hover:bg-emerald-50/80 transition inline-flex flex-col items-center justify-center gap-0.5"
                      >
                        {hasFee ? (
                          <span className={`text-sm sm:text-base font-extrabold ${feeCls}`}>{Number(pct).toFixed(2)}%</span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full border border-dashed border-amber-400 bg-amber-50 text-amber-700 text-xs font-semibold">+ Đặt phí</span>
                        )}
                        {sap !== null && sap !== undefined && (
                          <span className="text-[11px] font-semibold text-amber-600">
                            Mốc kế tiếp: {Number(sap).toFixed(2)}% · từ {formatShortDateVN(row.leaf.pcks_thoidiem_sap_ap_dung)}
                          </span>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
