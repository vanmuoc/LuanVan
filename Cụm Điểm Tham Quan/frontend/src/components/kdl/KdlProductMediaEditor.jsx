import { useState } from 'react';
import { toApiError } from '../../config/http';

const INPUT =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';
const BTN = 'px-3 rounded-xl bg-slate-700 hover:bg-slate-800 text-white text-sm font-semibold';

/** Thêm/xóa ảnh & video của sản phẩm (mọi thay đổi đều làm sản phẩm quay về Chưa gửi duyệt). */
export function KdlProductMediaEditor({ item, ma, isDv, onAddMedia, onRemoveMedia }) {
  const [anhUrl, setAnhUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const act = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const images = (item?.hinh_anh || []).map((x) => ({
    ma: isDv ? x.hadvkdl_ma : x.hadtq_ma,
    thutu: isDv ? x.hadvkdl_thutu : x.hadtq_sothutu,
  }));
  const videos = (item?.video || []).map((x) => ({
    ma: isDv ? x.vdvkdl_ma : x.vdtq_ma,
    ten: isDv ? x.vdvkdl_ten : x.vdtq_ten,
  }));

  return (
    <div className="border-t border-slate-100 pt-3 space-y-2">
      <p className="text-sm font-semibold text-slate-700">
        Ảnh / Video (thêm hoặc xóa sẽ chuyển về Chưa gửi duyệt)
      </p>
      <div className="flex flex-wrap gap-2">
        {images.map((x) => (
          <span key={x.ma} className="inline-flex items-center gap-1 text-xs bg-slate-100 rounded-lg px-2 py-1">
            Ảnh #{x.thutu + 1}
            <button type="button" disabled={busy} onClick={() => act(() => onRemoveMedia(ma, 'anh', x.ma))} className="text-rose-600">×</button>
          </span>
        ))}
        {videos.map((x) => (
          <span key={x.ma} className="inline-flex items-center gap-1 text-xs bg-slate-100 rounded-lg px-2 py-1">
            {x.ten}
            <button type="button" disabled={busy} onClick={() => act(() => onRemoveMedia(ma, 'video', x.ma))} className="text-rose-600">×</button>
          </span>
        ))}
        {images.length === 0 && videos.length === 0 && <span className="text-xs text-slate-400">Chưa có ảnh/video</span>}
      </div>
      <div className="flex gap-2">
        <input value={anhUrl} onChange={(e) => setAnhUrl(e.target.value)} placeholder="URL ảnh mới" className={INPUT} />
        <button type="button" disabled={busy || !anhUrl.trim()} onClick={() => act(async () => { await onAddMedia(ma, { hinh_anh: [{ link: anhUrl }] }); setAnhUrl(''); })} className={BTN}>Thêm ảnh</button>
      </div>
      <div className="flex gap-2">
        <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="URL video mới" className={INPUT} />
        <button type="button" disabled={busy || !videoUrl.trim()} onClick={() => act(async () => { await onAddMedia(ma, { video: [{ link: videoUrl, ten: 'Video' }] }); setVideoUrl(''); })} className={BTN}>Thêm video</button>
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <p className="text-xs text-slate-400">{isDv ? 'Ảnh đầu tiên là ảnh đại diện dịch vụ.' : 'Ảnh đầu tiên là ảnh đại diện điểm tham quan.'}</p>
    </div>
  );
}
