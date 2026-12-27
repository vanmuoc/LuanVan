import { useState } from 'react';
import { ChevronLeft, ChevronRight, Filter, MessageSquareMore } from 'lucide-react';
import { useKdlReviews } from '../../hooks/useReviews';
import { Stars } from '../../components/common/ReviewListSection';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { ReviewReplyModal } from '../../components/kdl/ReviewReplyModal';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { useToast } from '../../contexts/ToastContext';
import { formatDateTimeVN, resolveMediaUrl } from '../../utils/formatters';

const LOAI_OPTIONS = [
  { value: '', label: 'Tất cả loại' },
  { value: 'dich-vu', label: 'Dịch vụ' },
  { value: 'diem-tham-quan', label: 'Điểm tham quan' },
  { value: 'phuc-vu', label: 'Chất lượng phục vụ' },
];
const entityType = (loai) => (loai === 'phuc-vu' ? 'kdl' : loai);
const SELECT = 'rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500';

function ReviewCard({ item, onReply }) {
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <EntityNewTabLink type={entityType(item.loai)} slug={item.doi_tuong.slug} label={item.doi_tuong.ten} className="text-sm font-bold" />
          <p className="mt-0.5 text-[11px] text-slate-400">{item.ten_khach} · {formatDateTimeVN(item.thoidiem)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Stars value={item.sao} className="w-3.5 h-3.5" />
          <span className="text-xs font-bold text-slate-700">{item.sao}/5</span>
        </div>
      </div>
      {item.noidung && <p className="whitespace-pre-line text-sm text-slate-700">{item.noidung}</p>}
      {(item.hinhanh || item.video) && (
        <div className="flex flex-wrap gap-2">
          {item.hinhanh && (
            <a href={resolveMediaUrl(item.hinhanh)} target="_blank" rel="noopener noreferrer">
              <img src={resolveMediaUrl(item.hinhanh)} alt="Ảnh đánh giá" className="h-20 w-28 rounded-lg object-cover border border-slate-200" />
            </a>
          )}
          {item.video && <video src={resolveMediaUrl(item.video)} controls preload="metadata" className="h-20 w-32 rounded-lg bg-slate-900" />}
        </div>
      )}
      {item.phan_hoi ? (
        <div className="rounded-lg bg-brand-50/70 p-2.5 text-xs text-brand-900">
          <p className="font-bold">Đã phản hồi · {formatDateTimeVN(item.phan_hoi.thoidiem)}</p>
          <p className="mt-0.5 whitespace-pre-line text-slate-700">{item.phan_hoi.noidung}</p>
          <button type="button" onClick={() => onReply(item)} className="mt-1.5 font-bold text-brand-700 hover:underline">Sửa phản hồi</button>
        </div>
      ) : (
        <button type="button" onClick={() => onReply(item)} className="inline-flex items-center gap-1 rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 hover:bg-brand-100">
          <MessageSquareMore className="w-3.5 h-3.5" /> Phản hồi
        </button>
      )}
    </li>
  );
}

export default function KdlReviewsPage() {
  const r = useKdlReviews();
  const toast = useToast();
  const [replyTarget, setReplyTarget] = useState(null);

  return (
    <div className="py-6 space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
          <MessageSquareMore className="w-6 h-6 text-brand-700" /> Đánh giá &amp; Phản hồi
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Tổng hợp đánh giá chất lượng phục vụ, dịch vụ và điểm tham quan. Phản hồi công khai để xây dựng uy tín.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <Filter className="w-4 h-4 text-slate-400" />
        <select value={r.loai} onChange={(e) => r.setLoai(e.target.value)} className={SELECT}>
          {LOAI_OPTIONS.map((o) => <option key={o.value || 'all'} value={o.value}>{o.label}</option>)}
        </select>
        <select value={r.sao} onChange={(e) => r.setSao(e.target.value)} className={SELECT}>
          <option value="">Tất cả số sao</option>
          {[5, 4, 3, 2, 1].map((s) => <option key={s} value={s}>{s} sao</option>)}
        </select>
        <select value={r.trangThai} onChange={(e) => r.setTrangThai(e.target.value)} className={SELECT}>
          <option value="">Tất cả trạng thái</option>
          <option value="chua">Chưa phản hồi</option>
          <option value="da">Đã phản hồi</option>
        </select>
        <span className="ml-auto text-xs font-semibold text-slate-500 tabular-nums">{r.meta.total} đánh giá</span>
      </div>

      {r.loading ? (
        <PageSkeleton rows={3} />
      ) : r.error ? (
        <ErrorState message={r.error.message} onRetry={r.reload} />
      ) : r.items.length === 0 ? (
        <EmptyState icon={MessageSquareMore} title="Chưa có đánh giá phù hợp" description="Thử đổi bộ lọc hoặc chờ khách hàng gửi đánh giá sau khi hoàn thành đơn." />
      ) : (
        <ul className="space-y-2">
          {r.items.map((item) => <ReviewCard key={item.token} item={item} onReply={setReplyTarget} />)}
        </ul>
      )}

      {r.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-1">
          <button type="button" disabled={r.page <= 1} onClick={() => r.setPage(r.page - 1)} className="rounded-lg border border-slate-300 p-1.5 text-slate-600 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">{r.page}/{r.meta.totalPages}</span>
          <button type="button" disabled={r.page >= r.meta.totalPages} onClick={() => r.setPage(r.page + 1)} className="rounded-lg border border-slate-300 p-1.5 text-slate-600 disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
        </div>
      )}

      <ReviewReplyModal
        open={Boolean(replyTarget)}
        review={replyTarget}
        onClose={() => setReplyTarget(null)}
        onSubmit={async (token, noidungphanhoi) => {
          await r.reply(token, noidungphanhoi);
          toast.success('Đã gửi phản hồi đánh giá');
        }}
      />
    </div>
  );
}
