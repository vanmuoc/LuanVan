import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { buildPageTokens, PAGE_SIZES } from '../../utils/listPageSize';

const BTN = 'touch-target inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed';

/** Phân trang rời rạc đồng bộ URL cho các trang Khám phá công khai (chọn số dòng + nhảy nhanh tới trang). */
export function ExplorePagination({ meta, page, pageSize = PAGE_SIZES[0], onPage, onPageSize }) {
  const total = meta?.total || 0;
  const totalPages = Math.max(1, meta?.totalPages || 1);
  const current = meta?.page || page || 1;
  const size = meta?.pageSize || pageSize || PAGE_SIZES[0];
  const [draft, setDraft] = useState(String(current));

  useEffect(() => { setDraft(String(current)); }, [current]);

  if (!meta || total <= 0) return null;

  const start = (current - 1) * size + 1;
  const end = Math.min(total, current * size);
  const tokens = buildPageTokens(current, totalPages);

  const jump = () => {
    const next = Number.parseInt(draft, 10);
    if (Number.isFinite(next)) onPage(Math.min(Math.max(next, 1), totalPages));
    else setDraft(String(current));
  };

  return (
    <nav
      className="space-y-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
      aria-label="Phân trang kết quả"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-slate-600 tabular-nums">
          Hiển thị <span className="text-slate-900">{start}–{end}</span> / <span className="text-slate-900">{total}</span>
        </p>

        {onPageSize && (
          <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600">
            <span>Số dòng/trang</span>
            <select
              value={size}
              onChange={(e) => onPageSize(Number(e.target.value))}
              aria-label="Chọn số dòng mỗi trang"
              className="touch-target rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 focus:border-brand-500 focus:outline-none"
            >
              {PAGE_SIZES.map((s) => <option key={s} value={s}>{s} dòng</option>)}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-slate-100 pt-2.5">
          <button type="button" onClick={() => onPage(1)} disabled={current <= 1} className={BTN} aria-label="Trang đầu" title="Trang đầu">
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => onPage(current - 1)} disabled={current <= 1} className={`${BTN} gap-1 px-3`}>
            <ChevronLeft className="w-4 h-4" /> Trước
          </button>

          {tokens.map((tok) => (
            typeof tok === 'string' ? (
              <span key={tok} className="px-1.5 text-sm font-semibold text-slate-400 select-none">…</span>
            ) : (
              <button
                key={tok}
                type="button"
                onClick={() => onPage(tok)}
                aria-current={tok === current ? 'page' : undefined}
                className={`touch-target min-w-10 rounded-xl border px-3 py-2 text-sm font-bold tabular-nums transition ${
                  tok === current
                    ? 'border-brand-700 bg-brand-700 text-white shadow-xs'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tok}
              </button>
            )
          ))}

          <button type="button" onClick={() => onPage(current + 1)} disabled={current >= totalPages} className={`${BTN} gap-1 px-3`}>
            Sau <ChevronRight className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => onPage(totalPages)} disabled={current >= totalPages} className={BTN} aria-label="Trang cuối" title="Trang cuối">
            <ChevronsRight className="w-4 h-4" />
          </button>

          <div className="ml-1 flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500">Đến</span>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') jump(); }}
              onBlur={() => { if (String(current) !== draft) setDraft(String(current)); }}
              inputMode="numeric"
              aria-label="Nhập số trang"
              className="touch-target w-14 rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-center text-sm font-semibold text-slate-800 tabular-nums"
            />
            <span className="text-xs font-semibold text-slate-500 tabular-nums">/{totalPages}</span>
            <button
              type="button"
              onClick={jump}
              className="touch-target rounded-xl border border-brand-300 bg-brand-50 px-3 py-1.5 text-xs sm:text-sm font-bold text-brand-700 hover:bg-brand-100"
            >
              Đi
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
