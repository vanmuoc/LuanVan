import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Phân trang dùng chung cho các trang Khám phá công khai (nút chạm >= 44px). */
export function ExplorePagination({ meta, page, onPage }) {
  if (!meta || meta.total <= 0) return null;
  const pageSize = meta.pageSize || 20;
  const start = (meta.page - 1) * pageSize + 1;
  const end = Math.min(meta.total, meta.page * pageSize);

  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3"
      aria-label="Phân trang kết quả"
    >
      <p className="text-sm font-semibold text-slate-600 tabular-nums">
        Hiển thị <span className="text-slate-900">{start}–{end}</span> / <span className="text-slate-900">{meta.total}</span>
      </p>

      {meta.totalPages > 1 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPage(page - 1)}
            disabled={page <= 1}
            className="touch-target inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
          >
            <ChevronLeft className="w-4 h-4" />
            Trước
          </button>
          <span className="px-2 text-sm font-semibold text-slate-600 tabular-nums">
            Trang {meta.page} / {meta.totalPages}
          </span>
          <button
            type="button"
            onClick={() => onPage(page + 1)}
            disabled={page >= meta.totalPages}
            className="touch-target inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
          >
            Sau
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </nav>
  );
}
