import { ChevronLeft, ChevronRight, Loader2, MessageSquareMore, Star } from 'lucide-react';
import { usePublicReviews } from '../../hooks/useReviews';
import { formatDateTimeVN, resolveMediaUrl } from '../../utils/formatters';

export function Stars({ value = 0, className = 'w-4 h-4' }) {
  const full = Math.round(Number(value) || 0);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${className} ${i <= full ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
        />
      ))}
    </span>
  );
}

function Distribution({ summary }) {
  const total = summary.so_danh_gia || 0;
  return (
    <div className="space-y-1">
      {[5, 4, 3, 2, 1].map((sao) => {
        const count = summary.phan_bo?.[sao] || 0;
        const pct = total ? Math.round((count / total) * 100) : 0;
        return (
          <div key={sao} className="flex items-center gap-2 text-[11px] text-slate-500">
            <span className="w-8 tabular-nums">{sao} sao</span>
            <div className="h-1.5 flex-1 rounded-full bg-slate-100">
              <div className="h-1.5 rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
            </div>
            <span className="w-8 text-right tabular-nums">{count}</span>
          </div>
        );
      })}
    </div>
  );
}

function ReviewItem({ item }) {
  return (
    <li className="rounded-xl border border-slate-100 bg-white p-3 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-800">{item.ten_khach}</span>
        <span className="text-[11px] text-slate-400">{formatDateTimeVN(item.thoidiem)}</span>
      </div>
      <Stars value={item.sao} />
      {item.noidung && <p className="text-sm text-slate-600 whitespace-pre-line">{item.noidung}</p>}
      {(item.hinhanh || item.video) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {item.hinhanh && (
            <a href={resolveMediaUrl(item.hinhanh)} target="_blank" rel="noopener noreferrer">
              <img src={resolveMediaUrl(item.hinhanh)} alt="Ảnh đánh giá" className="h-20 w-28 rounded-lg object-cover border border-slate-200" />
            </a>
          )}
          {item.video && (
            <video src={resolveMediaUrl(item.video)} controls preload="metadata" className="h-20 w-32 rounded-lg bg-slate-900" />
          )}
        </div>
      )}
      {item.phan_hoi && (
        <div className="rounded-lg bg-brand-50/70 p-2.5 text-xs text-brand-900">
          <p className="font-bold">Phản hồi từ Khu du lịch</p>
          <p className="mt-0.5 whitespace-pre-line text-slate-700">{item.phan_hoi.noidung}</p>
        </div>
      )}
    </li>
  );
}

/** Khối đánh giá công khai dùng chung cho trang chi tiết KDL / Dịch vụ / Điểm tham quan. */
export function ReviewListSection({ type, slug }) {
  const { data, loading, error, page, setPage, reload } = usePublicReviews(type, slug);
  const meta = data?.meta || { page: 1, totalPages: 1 };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
      <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
        <MessageSquareMore className="w-4 h-4 text-brand-700" />
        Đánh giá từ du khách
      </h2>

      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Đang tải đánh giá…
        </p>
      ) : error ? (
        <button type="button" onClick={reload} className="text-sm font-semibold text-rose-600 hover:underline">
          {error.message} — Thử lại
        </button>
      ) : !data || data.so_danh_gia === 0 ? (
        <p className="text-sm italic text-slate-400">Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ cảm nhận!</p>
      ) : (
        <>
          <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 sm:grid-cols-[auto_1fr]">
            <div className="text-center">
              <p className="text-3xl font-extrabold text-slate-900 tabular-nums">{data.diem_trung_binh}</p>
              <Stars value={data.diem_trung_binh} />
              <p className="mt-0.5 text-[11px] text-slate-500">{data.so_danh_gia} đánh giá</p>
            </div>
            <Distribution summary={data} />
          </div>

          <ul className="space-y-2">
            {data.items.map((item, index) => (
              <ReviewItem key={`${item.thoidiem}-${index}`} item={item} />
            ))}
          </ul>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-1">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-300 p-1.5 text-slate-600 disabled:opacity-40">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">{page}/{meta.totalPages}</span>
              <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-300 p-1.5 text-slate-600 disabled:opacity-40">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
