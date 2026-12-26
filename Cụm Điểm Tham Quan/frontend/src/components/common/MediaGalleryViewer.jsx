import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, ImageOff, Maximize2, Play } from 'lucide-react';
import { CenterModal } from './CenterModal';
import { resolveMediaUrl as resolveLink } from '../../utils/formatters';

/** Carousel ảnh chính (phím ←/→, tự cuộn thumbnail giữa khung) + lightbox + video. */
export function MediaGalleryViewer({ images = [], videos = [], name }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const stripRef = useRef(null);
  const thumbRefs = useRef([]);

  useEffect(() => {
    if (activeIdx >= images.length) setActiveIdx(0);
  }, [images.length, activeIdx]);

  useEffect(() => {
    const strip = stripRef.current;
    const thumb = thumbRefs.current[activeIdx];
    if (!strip || !thumb) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const target = thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2;
    strip.scrollTo({ left: Math.max(0, target), behavior: reduce ? 'auto' : 'smooth' });
  }, [activeIdx]);

  const count = images.length;
  const current = count > 0 ? images[activeIdx] || images[0] : null;
  const prev = () => count > 1 && setActiveIdx((i) => (i - 1 + count) % count);
  const next = () => count > 1 && setActiveIdx((i) => (i + 1) % count);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
  };

  return (
    <div className="space-y-3" onKeyDown={onKeyDown} tabIndex={count > 1 ? 0 : undefined}>
      {count === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 aspect-[16/10] flex flex-col items-center justify-center gap-2 text-slate-400">
          <ImageOff className="w-9 h-9" />
          <span className="text-sm font-medium">Chưa có ảnh cho nội dung này</span>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            <button type="button" onClick={() => setLightboxOpen(true)} className="w-full h-full block" aria-label="Phóng to ảnh">
              <img src={resolveLink(current.link)} alt={current.mota || `${name || 'Ảnh'} ${activeIdx + 1}`} className="w-full h-full object-cover" />
            </button>
            <span className="absolute top-3 left-3 rounded-full bg-slate-900/65 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm tabular-nums">{activeIdx + 1} / {count}</span>
            <span className="absolute top-3 right-3 rounded-full bg-slate-900/65 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">{activeIdx === 0 ? 'Ảnh bìa' : `Ảnh ${activeIdx + 1}`}</span>
            <button type="button" onClick={() => setLightboxOpen(true)} aria-label="Xem toàn màn hình" className="absolute bottom-3 right-3 rounded-full bg-slate-900/65 hover:bg-slate-900/85 p-2 text-white backdrop-blur-sm transition">
              <Maximize2 className="w-4 h-4" />
            </button>
            {count > 1 && (
              <>
                <button type="button" onClick={prev} aria-label="Ảnh trước" className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 hover:bg-white p-2 text-slate-800 shadow-md transition">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button type="button" onClick={next} aria-label="Ảnh kế tiếp" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 hover:bg-white p-2 text-slate-800 shadow-md transition">
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {count > 1 && (
            <div ref={stripRef} className="flex items-center gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.ma || idx}
                  ref={(el) => { thumbRefs.current[idx] = el; }}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Chọn ảnh ${idx + 1}`}
                  aria-pressed={idx === activeIdx}
                  className={`relative shrink-0 w-20 sm:w-24 aspect-[4/3] overflow-hidden rounded-xl border-2 transition ${
                    idx === activeIdx ? 'border-brand-600 ring-2 ring-brand-200' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={resolveLink(img.link)} alt={`${name || 'Ảnh'} ${idx + 1}`} className="w-full h-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {videos.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Play className="w-4 h-4 text-brand-700" />
            Video giới thiệu ({videos.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {videos.map((video, idx) => {
              const src = resolveLink(video.link);
              const isDirect = /\.(mp4|webm|mov)(\?|$)/i.test(src) || String(video.link || '').startsWith('/uploads/');
              return (
                <div key={video.ma || idx} className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  {isDirect && <video src={src} controls preload="metadata" className="w-full aspect-video bg-slate-900" />}
                  <div className="px-3 py-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700 truncate">{video.ten || `Video ${idx + 1}`}</span>
                    <a href={src} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline shrink-0">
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

      <CenterModal open={lightboxOpen && Boolean(current)} title={current?.mota || name || 'Xem ảnh'} onClose={() => setLightboxOpen(false)} maxWidth="max-w-4xl">
        {current && (
          <div className="p-2 space-y-2">
            <img src={resolveLink(current.link)} alt={current.mota || name || 'Ảnh'} className="w-full max-h-[72dvh] object-contain rounded-xl bg-slate-50" />
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{current.mota || `Ảnh ${activeIdx + 1} / ${count}`}</span>
              {count > 1 && (
                <div className="flex gap-2">
                  <button type="button" onClick={prev} className="px-3 py-1 rounded-lg border border-slate-300 font-semibold hover:bg-slate-50">Trước</button>
                  <button type="button" onClick={next} className="px-3 py-1 rounded-lg border border-slate-300 font-semibold hover:bg-slate-50">Sau</button>
                </div>
              )}
            </div>
          </div>
        )}
      </CenterModal>
    </div>
  );
}
