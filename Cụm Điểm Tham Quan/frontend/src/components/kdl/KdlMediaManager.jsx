import { useRef, useState } from 'react';
import { ImagePlus, Film, Star, Trash2 } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/formatters';
import { validatePickedFile } from '../../utils/mediaUpload';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function KdlMediaManager({ images = [], videos = [], onUpload, onSetMain, onDeleteImage, onDeleteVideo, onError }) {
  const fileInputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [confirmItem, setConfirmItem] = useState(null);

  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!files.length) return;
    for (const f of files) {
      const msg = validatePickedFile(f, f.type.startsWith('video/') ? 'video' : 'image');
      if (msg) return onError?.({ response: { data: { message: msg } } });
    }
    const fd = new FormData();
    files.forEach((f) => fd.append(f.type.startsWith('video/') ? 'videos' : 'images', f));
    setBusy(true);
    try {
      await onUpload(fd);
    } catch (err) {
      onError?.(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Album Hình ảnh &amp; Video giới thiệu KDL</h3>
          <p className="text-xs sm:text-sm text-slate-500">
            Bắt buộc giữ tối thiểu 1 hình ảnh giới thiệu (ảnh chính có thứ tự = 0). Video giới thiệu không bắt buộc.
          </p>
        </div>
        <div>
          <input ref={fileInputRef} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" onChange={handleFilesSelected} className="hidden" />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="touch-target inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
          >
            <ImagePlus className="w-4 h-4" />
            <span>{busy ? 'Đang tải lên...' : 'Tải thêm Ảnh / Video'}</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-bold text-slate-800">Hình ảnh giới thiệu ({images.length})</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {images.map((img) => {
            const isMain = img.hsgtkdl_thutu === 0;
            return (
              <div
                key={img.hsgtkdl_ma}
                className={`bg-white rounded-2xl border overflow-hidden shadow-sm flex flex-col ${
                  isMain ? 'border-accent-500 ring-2 ring-accent-100' : 'border-slate-200'
                }`}
              >
                <div className="aspect-video bg-slate-100 relative">
                  <img src={resolveMediaUrl(img.hsgtkdl_link)} alt={img.hsgtkdl_ten} loading="lazy" className="w-full h-full object-cover" />
                  {isMain && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent-500 text-white text-xs font-bold shadow">
                      <Star className="w-3 h-3 fill-current" /> Ảnh chính
                    </span>
                  )}
                </div>
                <div className="p-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-700 truncate">{img.hsgtkdl_ten}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {!isMain && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onSetMain(img.hsgtkdl_ma).catch((err) => onError?.(err))}
                        className="px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 text-xs font-semibold"
                      >
                        Đặt ảnh chính
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy || images.length <= 1}
                      onClick={() => setConfirmItem({ type: 'image', id: img.hsgtkdl_ma, name: img.hsgtkdl_ten })}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {videos.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Film className="w-4 h-4 text-brand-700" /> Video giới thiệu ({videos.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {videos.map((vid) => (
              <div key={vid.vgtkdl_ma} className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2">
                <video src={resolveMediaUrl(vid.vgtkdl_link)} controls className="w-full aspect-video rounded-xl bg-slate-900" />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700 truncate">{vid.vgtkdl_ten}</span>
                  <button type="button" onClick={() => setConfirmItem({ type: 'video', id: vid.vgtkdl_ma, name: vid.vgtkdl_ten })} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmItem)}
        title="Xác nhận xóa media"
        message={`Bạn có chắc muốn xóa "${confirmItem?.name}" khỏi hồ sơ Khu du lịch?`}
        loading={busy}
        onCancel={() => setConfirmItem(null)}
        onConfirm={async () => {
          setBusy(true);
          try {
            if (confirmItem.type === 'image') await onDeleteImage(confirmItem.id);
            else await onDeleteVideo(confirmItem.id);
            setConfirmItem(null);
          } catch (err) {
            onError?.(err);
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
