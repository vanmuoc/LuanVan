export function PageSkeleton({ rows = 4 }) {
  return (
    <div className="w-full space-y-4 animate-pulse py-4">
      <div className="h-8 w-56 bg-slate-200 rounded-lg" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="h-4 w-2/3 bg-slate-200 rounded" />
            <div className="h-3 w-full bg-slate-100 rounded" />
            <div className="h-3 w-4/5 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
