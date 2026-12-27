import { useEffect, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { toApiError } from '../../config/http';

/** [KDL-15] Phản hồi đánh giá: chỉ gửi nội dung phản hồi, không sửa sao/nội dung của khách. */
export function ReviewReplyModal({ open, review, onClose, onSubmit }) {
  const [noidung, setNoidung] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setNoidung(review?.phan_hoi?.noidung || '');
    setError('');
  }, [open, review?.token]);

  if (!review) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!noidung.trim()) { setError('Vui lòng nhập nội dung phản hồi'); return; }
    setBusy(true); setError('');
    try {
      await onSubmit(review.token, noidung.trim());
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <CenterModal open={open} title={`Phản hồi đánh giá — ${review.doi_tuong.ten}`} onClose={onClose} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
          <p className="font-semibold text-slate-800">{review.ten_khach} · {review.sao} sao</p>
          {review.noidung && <p className="mt-1 whitespace-pre-line">{review.noidung}</p>}
        </div>
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-slate-700">Nội dung phản hồi *</span>
          <textarea rows={4} maxLength={2000} value={noidung} onChange={(e) => setNoidung(e.target.value)} placeholder="Cảm ơn bạn đã chia sẻ. Chúng tôi ghi nhận và sẽ cải thiện…" className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </label>
        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Hủy</button>
          <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Gửi phản hồi
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
