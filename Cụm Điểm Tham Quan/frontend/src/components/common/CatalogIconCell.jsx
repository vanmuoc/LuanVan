import { isMediaPath, resolveMediaUrl } from '../../utils/formatters';

/** Hiển thị icon danh mục / logo ngân hàng: ảnh thật từ uploads/URL, hoặc emoji, hoặc '—'. */
export function CatalogIconCell({ value, alt = '', sizeClass = 'w-7 h-7' }) {
  if (!value) return <span className="text-slate-400">—</span>;
  if (isMediaPath(value)) {
    return (
      <img
        src={resolveMediaUrl(value)}
        alt={alt}
        loading="lazy"
        className={`${sizeClass} rounded-md object-contain border border-slate-200 bg-white`}
      />
    );
  }
  return <span className="text-base leading-none">{String(value).slice(0, 8)}</span>;
}
