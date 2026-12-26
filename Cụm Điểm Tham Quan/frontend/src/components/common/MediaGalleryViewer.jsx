import { useState } from 'react';
import { ExternalLink, ImageOff, Images, Play } from 'lucide-react';
import { CenterModal } from './CenterModal';
import { resolveMediaUrl as resolveLink } from '../../utils/formatters';

/** Bộ sưu tập ảnh (lightbox) + trình phát video trực tiếp của sản phẩm công khai. */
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
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <Play className="w-4 h-4 text-brand-700" />
            Video giới thiệu ({videos.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {videos.map((video, idx) => {
              const src = resolveLink(video.link);
              const isLocalOrDirect = /\.(mp4|webm|mov)(\?|$)/i.test(src) || String(video.link || '').startsWith('/uploads/');
              return (
                <div key={video.ma || idx} className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  {isLocalOrDirect ? (
                    <video src={src} controls preload="metadata" className="w-full aspect-video bg-slate-900" />
                  ) : null}
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700 truncate">{video.ten || `Video ${idx + 1}`}</span>
                    <a
                      href={src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline shrink-0"
                    >
                      <span>Mở riêng</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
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
