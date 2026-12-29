import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Loader2, RotateCw } from 'lucide-react';
import { buildPageTokens, PAGE_SIZES } from '../../utils/listPageSize';

const NAV_BTN = 'rounded-lg border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed';

/**
 * Footer dùng chung cho danh sách cuộn-tải: hiển thị số dòng đã nạp, chọn số dòng mỗi trang,
 * dãy nút bấm nhanh tới trang và ô nhập số trang bất kỳ.
 */
export function ListFooter({
  page, pageSize, meta, shown = 0, loadingMore, hasMore, error,
  onPageSize, onGoto, onRetry, sentinelRef, unit = 'dòng', infinite = true,
}) {
  const totalPages = Math.max(1, meta?.totalPages || 0);
  const total = meta?.total || 0;
  const [draft, setDraft] = useState(String(page));

  useEffect(() => { setDraft(String(page)); }, [page]);

  const jump = () => {
    const next = Number.parseInt(draft, 10);
    if (Number.isFinite(next)) onGoto(Math.min(Math.max(next, 1), totalPages));
    else setDraft(String(page));
  };

  const tokens = buildPageTokens(page, totalPages);

  return (
    <>
      {sentinelRef && <div ref={sentinelRef} aria-hidden="true" className="h-2" />}
      <div className="space-y-2.5 border-t border-slate-200 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="tabular-nums">
            Đang hiển thị <b className="text-slate-700">{shown}</b>/{total} {unit}
          </span>
          <label className="flex items-center gap-1.5">
            <span>Số dòng/trang</span>
            <select
              value={pageSize}
              onChange={(event) => onPageSize(Number(event.target.value))}
              aria-label="Chọn số dòng mỗi trang"
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none"
            >
              {PAGE_SIZES.map((size) => <option key={size} value={size}>{size} dòng</option>)}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button type="button" disabled={page <= 1} onClick={() => onGoto(1)} className={NAV_BTN} aria-label="Trang đầu" title="Trang đầu">
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button type="button" disabled={page <= 1} onClick={() => onGoto(page - 1)} className={NAV_BTN} aria-label="Trang trước" title="Trang trước">
            <ChevronLeft className="w-4 h-4" />
          </button>

          {tokens.map((tok) => (
            typeof tok === 'string' ? (
              <span key={tok} className="px-1 text-xs font-semibold text-slate-400 select-none">…</span>
            ) : (
              <button
                key={tok}
                type="button"
                onClick={() => onGoto(tok)}
                aria-current={tok === page ? 'page' : undefined}
                className={`min-w-7 rounded-lg border px-2 py-1 text-xs font-bold tabular-nums transition ${
                  tok === page
                    ? 'border-brand-700 bg-brand-700 text-white shadow-xs'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {tok}
              </button>
            )
          ))}

          <button type="button" disabled={page >= totalPages} onClick={() => onGoto(page + 1)} className={NAV_BTN} aria-label="Trang sau" title="Trang sau">
            <ChevronRight className="w-4 h-4" />
          </button>
          <button type="button" disabled={page >= totalPages} onClick={() => onGoto(totalPages)} className={NAV_BTN} aria-label="Trang cuối" title="Trang cuối">
            <ChevronsRight className="w-4 h-4" />
          </button>

          <div className="ml-1 flex items-center gap-1">
            <span className="text-xs font-semibold text-slate-500">Đến</span>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') jump(); }}
              onBlur={() => { if (String(page) !== draft) setDraft(String(page)); }}
              inputMode="numeric"
              aria-label="Nhập số trang"
              className="w-12 rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-center text-xs font-semibold text-slate-700 tabular-nums"
            />
            <span className="text-xs font-semibold text-slate-500 tabular-nums">/{totalPages}</span>
            <button
              type="button"
              onClick={jump}
              className="rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 hover:bg-brand-100"
            >
              Đi
            </button>
          </div>
        </div>

        {infinite && (
          <div className="text-center text-[11px] text-slate-400">
            {error ? (
              <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline">
                <RotateCw className="w-3 h-3" /> Tải thêm thất bại – Thử lại
              </button>
            ) : loadingMore ? (
              <span className="inline-flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Đang tải thêm…</span>
            ) : !hasMore && total > 0 ? (
              'Đã hiển thị hết'
            ) : (
              'Cuộn xuống để tải thêm'
            )}
          </div>
        )}
      </div>
    </>
  );
}
