import { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, MapPin, ShoppingBag, Ticket } from 'lucide-react';
import { EntityNewTabLink } from './EntityNewTabLink';
import { ProductCardMedia } from './ProductCardMedia';
import { useHoverImageCycle } from '../../hooks/useHoverImageCycle';
import { formatCurrencyVND } from '../../utils/formatters';
import { PRODUCT_SPEC, DETAIL_BASE, CARD_LINK, albumImages } from '../../utils/productCardData';

/** Thẻ Dịch vụ / Điểm tham quan dùng chung cho Trang chủ, Khám phá & Live Preview KDL. */
export function ProductCard({ kind = 'dich-vu', item, openInNewTab = true }) {
  const spec = PRODUCT_SPEC[kind];
  const location = useLocation();
  const navigate = useNavigate();
  const images = useMemo(() => albumImages(item), [item]);
  const gallery = useHoverImageCycle(images.length);
  const name = item[spec.name] || 'Tên sản phẩm';
  const price = item.gia_thap_nhat;
  const rating = Number(item.kdl_danhgia) || 0;
  const buys = Number(item[spec.buys]) || 0;
  const likes = Number(item[spec.likes]) || 0;
  const maxPerDay = Number(item[spec.max]) || 0;
  const detailBase = DETAIL_BASE[spec.type];
  const detailTo = item[spec.slug] ? `${detailBase}/${encodeURIComponent(item[spec.slug])}` : detailBase;
  const kdlTo = item.kdl_slug ? `/khu-du-lich/${encodeURIComponent(item.kdl_slug)}` : '/khu-du-lich';
  const linkState = openInNewTab ? undefined : { from: location.pathname + location.search };
  // Tab mới theo quy ước hệ thống; nếu trình duyệt chặn popup thì mở ngay trong tab hiện tại để không "bấm mà không có gì xảy ra".
  const openInNewTabSafe = (event, fallback) => {
    if (!openInNewTab || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const href = event.currentTarget.getAttribute('href') || fallback;
    const win = window.open(href, '_blank');
    if (win) win.opener = null;
    else navigate(href);
  };
  const openDetail = (event) => openInNewTabSafe(event, detailTo);
  const openKdl = (event) => openInNewTabSafe(event, kdlTo);
  // Cả thân card bấm được: pseudo-element của link tên phủ toàn card (tránh lồng <a> trong <a>).
  const nameCls = `${CARD_LINK} text-base font-bold text-slate-900 hover:text-brand-700 hover:no-underline line-clamp-2 leading-snug`;
  const kdlCls = 'relative z-10 truncate text-xs font-medium text-slate-600 hover:text-brand-700';

  return (
    <article
      {...gallery.handlers}
      className="group relative rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:border-brand-500/50 hover:shadow-md hover:shadow-brand-900/5 overflow-hidden flex flex-col focus-within:ring-2 focus-within:ring-brand-500/30"
    >
      <ProductCardMedia
        images={images}
        alt={name}
        badge={item[spec.group] || spec.label}
        rating={rating}
        active={gallery.active}
        armed={gallery.armed}
        hovered={gallery.hovered}
      />

      <div className="p-4 flex flex-col gap-1.5 flex-1">
        <div className="flex flex-col gap-0.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700 line-clamp-1">
            {item[spec.group] || spec.label}
          </p>
          {item[spec.category] && (
            <p className="text-[11px] font-semibold text-slate-500 line-clamp-2">{item[spec.category]}</p>
          )}
        </div>

        {openInNewTab ? (
          <EntityNewTabLink type={spec.type} slug={item[spec.slug]} label={name} showIcon={false} className={nameCls} onClick={openDetail} />
        ) : (
          <Link to={detailTo} state={linkState} className={nameCls}>{name}</Link>
        )}

        <p className="text-xs text-slate-500 inline-flex items-center gap-1 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
          {openInNewTab ? (
            <EntityNewTabLink
              type="kdl"
              slug={item.kdl_slug}
              label={item.kdl_ten || 'Khu du lịch'}
              showIcon={false}
              className={kdlCls}
              onClick={openKdl}
            />
          ) : (
            <Link to={kdlTo} className={kdlCls}>{item.kdl_ten || 'Khu du lịch'}</Link>
          )}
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
          <span
            aria-hidden="true"
            className="touch-target inline-flex items-center justify-center rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs shrink-0"
          >
            Xem chi tiết
          </span>
        </div>
      </div>
    </article>
  );
}
