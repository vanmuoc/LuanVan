import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, RotateCw } from 'lucide-react';
import { PAGE_SIZES } from '../../utils/listPageSize';

/**
 * Footer dùng chung cho danh sách cuộn-tải: hiển thị số dòng đã nạp, chọn số dòng mỗi lần tải,
 * và chọn trang (bấm số trang sẽ nạp đúng trang đó rồi cuộn tiếp từ đó).
 */
export function ListFooter({
  page, pageSize, meta, shown = 0, loadingMore, hasMore, error, onPageSize, onGoto, onRetry, unit = 'dòng',
}) {
  const totalPages = Math.max(1, meta?.totalPages || 0);
  const total = meta?.total || 0;
  const [draft, setDraft] = useState(String(page));

  useEffect(() => { setDraft(String(page)); }, [page]);

  const jump = () => {
    const next = Number.parseInt(draft, 10);
    if (Number.isFinite(next)) onGoto(next);
    else setDraft(String(page));
  };

  return (
    <div className="space-y-2 border-t border-slate-200 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span className="tabular-nums">
          Đang hiển thị <b className="text-slate-700">{shown}</b>/{total} {unit}
        </span>
        <label className="flex items-center gap-1.5">
          Số dòng
          <select
            value={pageSize}
            onChange={(event) => onPageSize(Number(event.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
          >
            {PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onGoto(page - 1)}
          className="rounded-lg border border-slate-300 p-1.5 text-slate-600 disabled:opacity-40"
          aria-label="Trang trước"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-semibold text-slate-500">Trang</span>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') jump(); }}
          onBlur={() => { if (String(page) !== draft) setDraft(String(page)); }}
          inputMode="numeric"
          aria-label="Chọn số trang"
          className="w-14 rounded-lg border border-slate-300 px-2 py-1 text-center text-xs font-semibold text-slate-700 tabular-nums"
        />
        <span className="text-xs font-semibold text-slate-500 tabular-nums">/ {totalPages}</span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onGoto(page + 1)}
          className="rounded-lg border border-slate-300 p-1.5 text-slate-600 disabled:opacity-40"
          aria-label="Trang sau"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={jump}
          className="rounded-lg border border-brand-300 bg-brand-50 px-2 py-1 text-xs font-bold text-brand-700 hover:bg-brand-100"
        >
          Đi
        </button>
      </div>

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
    </div>
  );
}
