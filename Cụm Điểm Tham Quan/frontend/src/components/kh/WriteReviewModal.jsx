import { useEffect, useMemo, useState } from 'react';
import { Loader2, Send, Star } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { MediaFileInput } from '../common/MediaFileInput';
import { useKhReviewEligibility } from '../../hooks/useReviews';
import { useKhReviewSubmit } from '../../hooks/useReviewSubmit';
import { toApiError } from '../../config/http';
import { isFileValue } from '../../utils/mediaUpload';
import { useToast } from '../../contexts/ToastContext';

const INPUT = 'w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';

/** [KH-16] Hộp thoại viết đánh giá cho phần đơn KDL đã HOÀN THÀNH. */
export function WriteReviewModal({ open, onClose, hdToken, kdlSlug, kdlTen }) {
  const toast = useToast();
  const { data, loading, error: loadError, reload } = useKhReviewEligibility(hdToken, kdlSlug, open);
  const { submit } = useKhReviewSubmit();
  const [targetKey, setTargetKey] = useState('');
  const [sao, setSao] = useState(5);
  const [noidung, setNoidung] = useState('');
  const [image, setImage] = useState('');
  const [video, setVideo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const options = useMemo(() => {
    if (!data) return [];
    const list = [];
    if (data.phuc_vu && !data.phuc_vu.da_danh_gia) {
      list.push({
        key: `khu-du-lich|${data.kdl.slug}`,
        loai: 'khu-du-lich',
        slug: data.kdl.slug,
        ten: `Chất lượng phục vụ — ${data.kdl.ten}`,
      });
    }
    (data.muc || []).filter((m) => !m.da_danh_gia).forEach((m) => {
      list.push({ key: `${m.loai}|${m.slug}`, loai: m.loai, slug: m.slug, ten: m.ten });
    });
    return list;
  }, [data]);

  useEffect(() => {
    if (!open) return;
    setSao(5); setNoidung(''); setImage(''); setVideo(''); setError('');
  }, [open]);

  useEffect(() => {
    if (options.length === 0) { setTargetKey(''); return; }
    if (!options.some((o) => o.key === targetKey)) setTargetKey(options[0].key);
  }, [options, targetKey]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const target = options.find((o) => o.key === targetKey);
    if (!target) { setError('Bạn đã đánh giá tất cả mục trong phần đơn này'); return; }
    setBusy(true); setError('');
    try {
      const payload = {
        hd_token: hdToken,
        kdl_slug: kdlSlug,
        loai: target.loai,
        slug: target.slug,
        sao,
        ...(noidung.trim() ? { noidung: noidung.trim() } : {}),
        ...(isFileValue(image) ? { images: image } : {}),
        ...(isFileValue(video) ? { videos: video } : {}),
      };
      await submit(payload);
      toast.success('Cảm ơn bạn đã gửi đánh giá');
      setSao(5); setNoidung(''); setImage(''); setVideo('');
      await reload();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <CenterModal open={open} title={`Đánh giá — ${kdlTen || 'Khu du lịch'}`} onClose={onClose} maxWidth="max-w-xl">
      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Đang kiểm tra điều kiện đánh giá…</p>
      ) : loadError ? (
        <p className="text-sm font-medium text-rose-600">{loadError.message}</p>
      ) : data && !data.da_hoan_thanh ? (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          Phần đơn tại Khu du lịch này chưa hoàn thành nên chưa thể đánh giá.
        </p>
      ) : options.length === 0 ? (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
          Bạn đã đánh giá tất cả dịch vụ, điểm tham quan và chất lượng phục vụ trong phần đơn này. Cảm ơn bạn!
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1">
            <span className="text-sm font-semibold text-slate-700">Chọn mục đánh giá *</span>
            <select value={targetKey} onChange={(e) => setTargetKey(e.target.value)} className={INPUT}>
              {options.map((o) => <option key={o.key} value={o.key}>{o.ten}</option>)}
            </select>
          </label>

          <div className="space-y-1">
            <span className="text-sm font-semibold text-slate-700">Số sao *</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setSao(n)} aria-label={`${n} sao`} className="p-1">
                  <Star className={`w-7 h-7 ${n <= sao ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                </button>
              ))}
              <span className="ml-1 text-sm font-bold text-slate-700">{sao}/5</span>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-sm font-semibold text-slate-700">Nội dung đánh giá</span>
            <textarea rows={3} maxLength={2000} value={noidung} onChange={(e) => setNoidung(e.target.value)} placeholder="Chia sẻ cảm nhận của bạn về trải nghiệm…" className={INPUT} />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-slate-700">Ảnh (tối đa 1)</span>
              <MediaFileInput kind="image" value={image} onChange={setImage} />
            </div>
            <div className="space-y-1">
              <span className="text-sm font-semibold text-slate-700">Video (tối đa 1)</span>
              <MediaFileInput kind="video" value={video} onChange={setVideo} />
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Đóng</button>
            <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl bg-accent-500 px-4 py-2 text-sm font-bold text-white hover:bg-accent-600 disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Gửi đánh giá
            </button>
          </div>
        </form>
      )}
    </CenterModal>
  );
}
