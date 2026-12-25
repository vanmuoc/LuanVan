import { useState } from 'react';
import { ImageOff, Images, Play } from 'lucide-react';
import { CenterModal } from './CenterModal';
import { resolveMediaUrl as resolveLink } from '../../utils/formatters';

/** Bộ sưu tập ảnh (lightbox) + danh sách video của một sản phẩm công khai. */
export function MediaGalleryViewer({ images = [], videos = [], name }) {
  const [preview, setPreview] = useState(null);

  return (
    <div className="space-y-3">
      {images.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-12 flex flex-col items-center gap-2 text-slate-400">
          <ImageOff className="w-8 h-8" />
          <span className="text-sm">Chưa có ảnh cho nội dung này</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {images.map((img, idx) => (
            <button
              key={img.ma || idx}
              type="button"
              onClick={() => setPreview(img)}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
              aria-label={`Xem ảnh ${idx + 1}`}
            >
              <img
                src={resolveLink(img.link)}
                alt={`${name || 'Ảnh'} ${idx + 1}`}
                className="w-full h-full object-cover transition group-hover:scale-105"
                loading="lazy"
              />
              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/70 px-2 py-0.5 text-[11px] text-white">
                <Images className="w-3 h-3" />
                {idx + 1}
              </span>
            </button>
          ))}
        </div>
      )}

      {videos.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <Play className="w-4 h-4 text-brand-700" />
            Video giới thiệu
          </h3>
          <ul className="space-y-1.5">
            {videos.map((video, idx) => (
              <li key={video.ma || idx}>
                <a
                  href={resolveLink(video.link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-brand-700 hover:text-ocean-600 hover:underline"
                >
                  {video.ten || `Video ${idx + 1}`}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <CenterModal open={Boolean(preview)} title={preview?.ten || name || 'Xem ảnh'} onClose={() => setPreview(null)} maxWidth="max-w-4xl">
        {preview && (
          <div className="p-3">
            <img src={resolveLink(preview.link)} alt={preview.ten || name || 'Ảnh'} className="w-full max-h-[70dvh] object-contain rounded-xl bg-slate-50" />
            {preview.mota && <p className="mt-2 text-sm text-slate-600">{preview.mota}</p>}
          </div>
        )}
      </CenterModal>
    </div>
  );
}
