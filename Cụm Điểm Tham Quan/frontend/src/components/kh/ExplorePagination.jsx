import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Phân trang dùng chung cho các trang Khám phá công khai (nút chạm >= 44px). */
export function ExplorePagination({ meta, page, onPage }) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <nav className="flex items-center justify-center gap-3 pt-2" aria-label="Phân trang kết quả">
      <button
        type="button"
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
        className="touch-target inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50"
      >
        <ChevronLeft className="w-4 h-4" />
        Trước
      </button>
      <span className="text-sm font-semibold text-slate-600">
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
    </nav>
  );
}
