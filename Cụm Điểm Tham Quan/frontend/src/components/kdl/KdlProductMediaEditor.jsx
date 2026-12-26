import { useRef, useState } from 'react';
import { Film, ImagePlus, Trash2 } from 'lucide-react';
import { toApiError } from '../../config/http';
import { resolveMediaUrl } from '../../utils/formatters';
import { UPLOAD_RULES, validatePickedFile } from '../../utils/mediaUpload';

/** Quản lý tải lên file Ảnh & Video thực tế của sản phẩm (cả lúc Tạo mới lẫn khi Sửa). */
export function KdlProductMediaEditor({
  item, ma, isDv,
  pendingImages = [], pendingVideos = [], onPendingChange,
  onAddMedia, onRemoveMedia,
}) {
  const imgRef = useRef(null);
  const vidRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isCreate = !ma;
  const images = (item?.hinh_anh || []).map((x) => ({
    ma: isDv ? x.hadvkdl_ma : x.hadtq_ma,
    link: isDv ? x.hadvkdl_link : x.hadtq_link,
    thutu: isDv ? x.hadvkdl_thutu : x.hadtq_sothutu,
  }));
  const videos = (item?.video || []).map((x) => ({
    ma: isDv ? x.vdvkdl_ma : x.vdtq_ma,
    ten: isDv ? x.vdvkdl_ten : x.vdtq_ten,
    link: isDv ? x.vdvkdl_link : x.vdtq_link,
  }));

  const handleFiles = async (e, kind) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    if (!raw.length) return;
    for (const f of raw) {
      const msg = validatePickedFile(f, kind);
      if (msg) return setError(msg);
    }
    setError('');
    if (isCreate) {
      if (kind === 'image') onPendingChange?.([...pendingImages, ...raw], pendingVideos);
      else onPendingChange?.(pendingImages, [...pendingVideos, ...raw]);
      return;
    }
    setBusy(true);
    try {
      const payload = kind === 'image' ? { images: raw } : { videos: raw };
      await onAddMedia(ma, payload);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const removeExisting = async (kind, itemMa) => {
    setBusy(true);
    setError('');
    try {
      await onRemoveMedia(ma, kind, itemMa);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-t border-slate-100 pt-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-700">
          {isCreate ? 'Ảnh / Video đính kèm khi tạo mới' : 'Ảnh / Video (thêm hoặc xóa sẽ chuyển về Chưa gửi duyệt)'}
        </p>
        <div className="flex flex-wrap gap-2">
          <input ref={imgRef} type="file" multiple accept={UPLOAD_RULES.image.accept} onChange={(e) => handleFiles(e, 'image')} className="hidden" />
          <input ref={vidRef} type="file" multiple accept={UPLOAD_RULES.video.accept} onChange={(e) => handleFiles(e, 'video')} className="hidden" />
          <button type="button" disabled={busy} onClick={() => imgRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 text-xs font-semibold">
            <ImagePlus className="w-3.5 h-3.5" /> Chọn ảnh
          </button>
          <button type="button" disabled={busy} onClick={() => vidRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold">
            <Film className="w-3.5 h-3.5" /> Chọn video
          </button>
        </div>
      </div>

      {(images.length > 0 || pendingImages.length > 0) && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {images.map((x) => (
            <div key={x.ma} className="relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
              <img src={resolveMediaUrl(x.link)} alt={`Ảnh ${x.thutu + 1}`} className="w-full h-full object-cover" />
              <button type="button" disabled={busy} onClick={() => removeExisting('anh', x.ma)} className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white shadow" title="Xóa ảnh">
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
          {pendingImages.map((file, idx) => (
            <div key={`${file.name}-${idx}`} className="relative aspect-[4/3] rounded-lg border border-dashed border-brand-400 bg-brand-50/60 p-2 flex flex-col justify-center items-center text-center">
              <ImagePlus className="w-4 h-4 text-brand-600 mb-1" />
              <span className="text-[10px] text-slate-700 line-clamp-2 break-all">{file.name}</span>
              <button type="button" onClick={() => onPendingChange?.(pendingImages.filter((_, i) => i !== idx), pendingVideos)} className="absolute top-1 right-1 p-0.5 rounded-full bg-slate-700 text-white">
                <Trash2 className="w-2.5 h-2.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {(videos.length > 0 || pendingVideos.length > 0) && (
        <div className="space-y-1.5">
          {videos.map((x) => (
            <div key={x.ma} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <span className="inline-flex items-center gap-1.5 truncate"><Film className="w-3.5 h-3.5 text-brand-700 shrink-0" />{x.ten}</span>
              <button type="button" disabled={busy} onClick={() => removeExisting('video', x.ma)} className="text-rose-600 font-semibold shrink-0">Xóa</button>
            </div>
          ))}
          {pendingVideos.map((file, idx) => (
            <div key={`${file.name}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-brand-50/60 border border-dashed border-brand-300 text-xs">
              <span className="inline-flex items-center gap-1.5 truncate"><Film className="w-3.5 h-3.5 text-brand-600 shrink-0" />{file.name}</span>
              <button type="button" onClick={() => onPendingChange?.(pendingImages, pendingVideos.filter((_, i) => i !== idx))} className="text-rose-600 font-semibold shrink-0">Bỏ</button>
            </div>
          ))}
        </div>
      )}

      {!images.length && !videos.length && !pendingImages.length && !pendingVideos.length && (
        <p className="text-xs text-slate-400">Chưa có ảnh/video. Ảnh: tối đa 5 MB; Video: tối đa 50 MB.</p>
      )}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
      <p className="text-[11px] text-slate-400">{isDv ? 'Ảnh đầu tiên là ảnh đại diện dịch vụ.' : 'Ảnh đầu tiên là ảnh đại diện điểm tham quan.'}</p>
    </div>
  );
}
