import { Heart, MapPin, ShoppingBag, Star, Ticket } from 'lucide-react';
import { EntityNewTabLink } from './EntityNewTabLink';
import { formatCurrencyVND, resolveMediaUrl } from '../../utils/formatters';

const SPEC = {
  'dich-vu': {
    type: 'dich-vu',
    label: 'Dịch vụ',
    name: 'dvkdl_ten',
    slug: 'dvkdl_slug',
    group: 'dmdvkdl_ten',
    category: 'ldvkql_ten',
    max: 'dvkdl_sovetoidatrongngay',
    likes: 'dvkdl_luotthich',
    buys: 'dvkdl_luotmua',
  },
  'diem-tham-quan': {
    type: 'diem-tham-quan',
    label: 'Điểm tham quan',
    name: 'dtq_ten',
    slug: 'dtq_slug',
    group: 'dmdtq_ten',
    category: 'ldtq_ten',
    max: 'dtq_sovetoidatrongngay',
    likes: 'dtq_luotthich',
    buys: 'dtq_luotmua',
  },
};

/** Thẻ Dịch vụ / Điểm tham quan nâng cấp dùng chung cho Trang chủ, Khám phá & Live Preview KDL. */
export function ProductCard({ kind = 'dich-vu', item }) {
  const spec = SPEC[kind];
  const cover = resolveMediaUrl(item.anh_bia);
  const price = item.gia_thap_nhat;
  const rating = Number(item.kdl_danhgia) || 0;
  const buys = Number(item[spec.buys]) || 0;
  const likes = Number(item[spec.likes]) || 0;
  const maxPerDay = Number(item[spec.max]) || 0;

  return (
    <article className="group rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:border-brand-500/50 hover:shadow-md overflow-hidden flex flex-col">
      <div className="relative aspect-[16/10] bg-gradient-to-br from-ocean-100 to-brand-100 overflow-hidden">
        {cover ? (
          <img
            src={cover}
            alt={item[spec.name]}
            loading="lazy"
            className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-ocean-700 text-sm font-semibold">
            Chưa có ảnh bìa
          </div>
        )}
        <span className="absolute top-2.5 left-2.5 max-w-[60%] truncate rounded-full bg-slate-900/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
          {item[spec.group] || spec.label}
        </span>
        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
          {rating > 0 ? rating.toFixed(1) : 'Mới'}
        </span>
      </div>

      <div className="p-4 flex flex-col gap-1.5 flex-1">
        <div className="flex flex-col gap-0.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700 line-clamp-1">
            {item[spec.group] || spec.label}
          </p>
          {item[spec.category] && (
            <p className="text-[11px] font-semibold text-slate-500 line-clamp-2">
              {item[spec.category]}
            </p>
          )}
        </div>

        <EntityNewTabLink
          type={spec.type}
          slug={item[spec.slug]}
          label={item[spec.name] || 'Tên sản phẩm'}
          showIcon={false}
          className="text-base font-bold text-slate-900 hover:text-brand-700 hover:no-underline line-clamp-2 leading-snug"
        />

        <p className="text-xs text-slate-500 inline-flex items-center gap-1 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
          <EntityNewTabLink
            type="kdl"
            slug={item.kdl_slug}
            label={item.kdl_ten || 'Khu du lịch'}
            showIcon={false}
            className="truncate text-xs font-medium text-slate-600 hover:text-brand-700"
          />
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-0.5">
          {maxPerDay > 0 && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Ticket className="w-3.5 h-3.5 text-slate-400" />
              {maxPerDay}/ngày
            </span>
          )}
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Heart className="w-3.5 h-3.5 text-slate-400" />
            {likes}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
            {buys} đã đặt
          </span>
        </div>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-slate-400 leading-none mb-0.5">Giá từ</p>
            <p className="text-lg font-extrabold text-accent-600 tabular-nums leading-tight">
              {price == null ? 'Liên hệ' : formatCurrencyVND(price)}
            </p>
          </div>
          <EntityNewTabLink
            type={spec.type}
            slug={item[spec.slug]}
            label="Xem chi tiết"
            showIcon={false}
            className="touch-target inline-flex items-center justify-center rounded-xl bg-brand-700 hover:bg-brand-800 hover:no-underline px-3.5 py-2 text-xs font-bold text-white shadow-xs shrink-0"
          />
        </div>
      </div>
    </article>
  );
}
