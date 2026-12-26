/** Khung xương đúng hình dáng ProductCard để tránh giật layout (CLS) khi tải danh sách. */
export function ProductCardSkeleton({ count = 8, gridClassName = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5 gap-4' }) {
  return (
    <div className={gridClassName} aria-hidden="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-sm flex flex-col"
        >
          <div className="aspect-[16/10] w-full bg-slate-200/80" />
          <div className="p-4 space-y-2.5 flex-1">
            <div className="space-y-1.5">
              <div className="h-3 w-1/3 rounded bg-slate-200/80" />
              <div className="h-3 w-3/5 rounded bg-slate-100" />
            </div>
            <div className="h-4 w-4/5 rounded bg-slate-200/80" />
            <div className="h-3 w-3/5 rounded bg-slate-100" />
            <div className="flex gap-2 pt-1">
              <div className="h-3 w-12 rounded bg-slate-100" />
              <div className="h-3 w-12 rounded bg-slate-100" />
            </div>
            <div className="pt-3 border-t border-slate-100 flex items-end justify-between">
              <div className="space-y-1">
                <div className="h-2.5 w-10 rounded bg-slate-100" />
                <div className="h-5 w-24 rounded bg-slate-200/80" />
              </div>
              <div className="h-9 w-24 rounded-xl bg-slate-200/80" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
