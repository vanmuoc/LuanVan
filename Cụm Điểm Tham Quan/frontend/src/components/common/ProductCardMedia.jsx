import { useEffect } from 'react';
import { Star } from 'lucide-react';

/**
 * Ảnh bìa + slideshow album của thẻ sản phẩm.
 * Trạng thái đổi ảnh do `useHoverImageCycle` ở ProductCard quản lý; component này chỉ hiển thị.
 */
export function ProductCardMedia({ images, alt, badge, rating, active, armed, hovered }) {
  useEffect(() => {
    if (!armed || images.length <= 1) return;
    images.slice(1).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [armed, images]);

  return (
    <div className="relative aspect-[16/10] bg-gradient-to-br from-ocean-100 to-brand-100 overflow-hidden">
      {images.length === 0 ? (
        <div className="w-full h-full flex items-center justify-center text-ocean-700 text-sm font-semibold">
          Chưa có ảnh bìa
        </div>
      ) : (
        images.map((src, index) => (index === 0 || armed) && (
          <img
            key={src}
            src={src}
            alt={index === 0 ? alt : ''}
            loading={index === 0 ? 'lazy' : 'eager'}
            className={`absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none ${
              index === active ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))
      )}
      <span className="absolute top-2.5 left-2.5 max-w-[60%] truncate rounded-full bg-slate-900/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
        {badge}
      </span>
      <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
        {rating > 0 ? rating.toFixed(1) : 'Mới'}
      </span>
      {hovered && images.length > 1 && (
        <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1 pointer-events-none" aria-hidden="true">
          {images.map((src, index) => (
            <span
              key={src}
              className={`h-1.5 w-1.5 rounded-full transition ${index === active ? 'bg-white' : 'bg-white/50'}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
