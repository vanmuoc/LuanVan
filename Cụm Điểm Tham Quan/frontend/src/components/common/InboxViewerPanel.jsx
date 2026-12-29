import { Bell, CheckCheck, Paperclip } from 'lucide-react';
import { useInbox } from '../../hooks/useInbox';
import { useToast } from '../../contexts/ToastContext';
import { EmptyState, ErrorState } from './EmptyState';
import { PageSkeleton } from './PageSkeleton';
import { ListFooter } from './ListFooter';
import { formatDateTimeVN, getUploadFileName, resolveMediaUrl } from '../../utils/formatters';

function Attachments({ files, images }) {
  if (!files?.length && !images?.length) return null;
  return (
    <div className="mt-2 space-y-2">
      {images?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((img, idx) => (
            <a key={`${img.link}-${idx}`} href={resolveMediaUrl(img.link)} target="_blank" rel="noopener noreferrer" title={img.mota || ''}>
              <img src={resolveMediaUrl(img.link)} alt={img.mota || 'Ảnh thông báo'} loading="lazy" className="h-20 w-28 rounded-lg object-cover border border-slate-200" />
            </a>
          ))}
        </div>
      )}
      {files?.length > 0 && (
        <ul className="space-y-1">
          {files.map((link, idx) => (
            <li key={`${link}-${idx}`}>
              <a href={resolveMediaUrl(link)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                <Paperclip className="w-3.5 h-3.5" /> {getUploadFileName(link)}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Hộp thư dùng chung cho KH / KDL / Sàn: lọc chưa đọc, đánh dấu đã đọc & tệp đính kèm. */
export function InboxViewerPanel({ role, title, subtitle, emptyText }) {
  const inbox = useInbox(role);
  const toast = useToast();

  const handleMarkAll = async () => {
    const res = await inbox.markAll();
    toast.success(`Đã đánh dấu ${res?.so_dong ?? 0} thông báo là đã đọc`);
  };
  const handleMark = async (token) => {
    await inbox.markRead(token);
    toast.success('Đã đánh dấu đã đọc');
  };

  return (
    <div className="py-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <Bell className="w-6 h-6 text-brand-700" /> {title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleMarkAll}
          disabled={inbox.meta.total === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-brand-300 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100 disabled:opacity-50"
        >
          <CheckCheck className="w-4 h-4" /> Đọc tất cả
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {[{ value: '', label: 'Tất cả' }, { value: 'chua', label: 'Chưa đọc' }].map((tab) => (
          <button
            key={tab.value || 'all'}
            type="button"
            onClick={() => inbox.setStatus(tab.value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              inbox.status === tab.value
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {inbox.loading && inbox.items.length === 0 ? (
        <PageSkeleton rows={3} />
      ) : inbox.error && inbox.items.length === 0 ? (
        <ErrorState message={inbox.error.message} onRetry={inbox.reload} />
      ) : inbox.items.length === 0 ? (
        <EmptyState icon={Bell} title="Hộp thư đang trống" description={emptyText} />
      ) : (
        <ul className="space-y-2">
          {inbox.items.map((item) => (
            <li key={item.token} className={`rounded-2xl border p-4 shadow-sm ${item.da_xem ? 'border-slate-200 bg-white' : 'border-brand-200 bg-brand-50/40'}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    {!item.da_xem && <span className="h-2 w-2 rounded-full bg-accent-500" aria-label="Chưa đọc" />}
                    {item.ten}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{formatDateTimeVN(item.thoidiem)}</p>
                </div>
                {!item.da_xem && (
                  <button type="button" onClick={() => handleMark(item.token)} className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50">
                    Đánh dấu đã đọc
                  </button>
                )}
              </div>
              <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700">{item.noidung}</p>
              <Attachments files={item.files} images={item.images} />
            </li>
          ))}
        </ul>
      )}

      {inbox.items.length > 0 && (
        <>
          <div ref={inbox.sentinelRef} aria-hidden="true" className="h-2" />
          <ListFooter
            page={inbox.page}
            pageSize={inbox.pageSize}
            meta={inbox.meta}
            shown={inbox.items.length}
            loadingMore={inbox.loadingMore}
            hasMore={inbox.hasMore}
            error={inbox.error}
            onPageSize={inbox.setPageSize}
            onGoto={inbox.goToPage}
            onRetry={inbox.loadMore}
            unit="thông báo"
          />
        </>
      )}
    </div>
  );
}
