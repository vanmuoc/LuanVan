import { useMemo } from 'react';
import { Building2, Pencil, Trash2 } from 'lucide-react';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { formatCurrencyVND, formatDateVN } from '../../utils/formatters';

function groupByKdl(chiTiet) {
  const map = new Map();
  for (const item of chiTiet) {
    if (!map.has(item.kdl_slug)) {
      map.set(item.kdl_slug, { kdl_slug: item.kdl_slug, kdl_ten: item.kdl_ten, items: [] });
    }
    map.get(item.kdl_slug).items.push(item);
  }
  return [...map.values()];
}

/** Gom các mục vé trong một lịch trình theo từng Khu du lịch, tên KDL/DV/DTQ luôn mở tab mới. */
export function ItineraryGroupByKdlCard({ chiTiet = [], busy = false, readOnly = false, onEdit, onRemove }) {
  const groups = useMemo(() => groupByKdl(chiTiet), [chiTiet]);

  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <div key={group.kdl_slug} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Building2 className="w-4 h-4 text-brand-700" />
            <EntityNewTabLink type="kdl" slug={group.kdl_slug} label={group.kdl_ten} className="text-sm font-bold" />
            <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
              {group.items.length} mục
            </span>
          </div>

          <ul className="space-y-2">
            {group.items.map((item) => (
              <li
                key={`${item.loai}:${item.item_token}`}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <EntityNewTabLink
                      type={item.loai}
                      slug={item.slug}
                      label={item.ten}
                      className="text-sm font-semibold"
                    />
                    <p className="text-xs text-slate-500">
                      {item.dtv_ten} · {item.kgpvkdl_ten} · {item.gio_bat_dau}–{item.gio_ket_thuc}
                    </p>
                    <p className="text-xs font-medium text-slate-700 tabular-nums">
                      {formatDateVN(item.ngay)} lúc {item.gio} · {item.soluong} vé × {formatCurrencyVND(item.dongia)}
                    </p>
                    {item.ghichu && (
                      <p className="text-xs italic text-slate-500">“{item.ghichu}”</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-sm font-bold text-brand-800 tabular-nums">
                      {formatCurrencyVND(item.thanhtien)}
                    </span>
                    {!readOnly && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onEdit?.(item)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-700 disabled:opacity-50"
                          title="Sửa số lượng / thời gian"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onRemove?.(item)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          title="Xóa mục khỏi lịch trình"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
