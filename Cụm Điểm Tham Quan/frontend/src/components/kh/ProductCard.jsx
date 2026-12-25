import { Heart, MapPin, ShoppingBag, Star } from 'lucide-react';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { formatCurrencyVND, resolveMediaUrl } from '../../utils/formatters';

const SPEC = {
  'dich-vu': {
    type: 'dich-vu',
    name: 'dvkdl_ten',
    slug: 'dvkdl_slug',
    group: 'dmdvkdl_ten',
    category: 'ldvkql_ten',
    views: 'dvkdl_luotxem',
    likes: 'dvkdl_luotthich',
    buys: 'dvkdl_luotmua',
  },
  'diem-tham-quan': {
    type: 'diem-tham-quan',
    name: 'dtq_ten',
    slug: 'dtq_slug',
    group: 'dmdtq_ten',
    category: 'ldtq_ten',
    views: 'dtq_luotxem',
    likes: 'dtq_luotthich',
    buys: 'dtq_luotmua',
  },
};

/** Thẻ Dịch vụ / Điểm tham quan đã duyệt dùng cho Trang chủ & danh sách Khám phá. */
export function ProductCard({ kind = 'dich-vu', item }) {
  const spec = SPEC[kind];
  const cover = resolveMediaUrl(item.anh_bia);
  const price = item.gia_thap_nhat;
  const rating = Number(item.kdl_danhgia) || 0;
  return (
    <article className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
      <div className="aspect-[16/10] bg-gradient-to-br from-ocean-100 to-brand-100 overflow-hidden">
        {cover ? (
          <img src={cover} alt={item[spec.name]} loading="lazy" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-ocean-700 text-sm font-semibold">
            Chưa có ảnh bìa
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col gap-2 flex-1">
        <EntityNewTabLink type={spec.type} slug={item[spec.slug]} label={item[spec.name]} className="text-base font-bold text-slate-900 line-clamp-2" />
        <p className="text-xs text-slate-500 line-clamp-1">
          {[item[spec.group], item[spec.category]].filter(Boolean).join(' · ') || 'Chưa phân loại'}
        </p>
        <p className="text-xs text-slate-500 inline-flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <EntityNewTabLink type="kdl" slug={item.kdl_slug} label={item.kdl_ten} showIcon={false} className="truncate text-xs" />
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <p className="text-base font-extrabold text-brand-700">
            {price == null ? 'Liên hệ' : formatCurrencyVND(price)}
          </p>
          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
            <span className="inline-flex items-center gap-0.5 text-amber-600">
              <Star className="w-3 h-3" />
              {rating > 0 ? rating.toFixed(1) : '—'}
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Heart className="w-3 h-3" />
              {Number(item[spec.likes]) || 0}
            </span>
            <span className="inline-flex items-center gap-0.5">
              <ShoppingBag className="w-3 h-3" />
              {Number(item[spec.buys]) || 0}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
