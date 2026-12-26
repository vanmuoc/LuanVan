import { Building2, Clock, MapPin, Ticket } from 'lucide-react';
import { EntityNewTabLink } from './EntityNewTabLink';
import { formatCurrencyVND } from '../../utils/formatters';

/** Thanh tóm tắt Giá thấp nhất & thông tin Khu du lịch ghim đỉnh trang chi tiết (tắt sticky khi ở trong Live Preview). */
export function ProductDetailSummaryBar({
  minPrice, kdlTen, kdlSlug, maxTickets, shiftCount, categoryLabel, disableSticky = false,
}) {
  const stickyCls = disableSticky ? '' : 'sticky z-20';
  const stickyStyle = disableSticky ? undefined : { top: 'var(--app-header-h, 64px)' };

  return (
    <section
      aria-label="Giá và thông tin khu du lịch"
      style={stickyStyle}
      className={`${stickyCls} rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur shadow-sm overflow-hidden`}
    >
      <div className="p-4 flex flex-col lg:flex-row lg:items-center lg:gap-6 gap-4">
        <div className="lg:pr-6 lg:border-r lg:border-slate-200 shrink-0">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Giá thấp nhất
          </p>
          <p className="text-2xl font-extrabold text-accent-600 tabular-nums leading-tight">
            {minPrice === null ? 'Liên hệ' : formatCurrencyVND(minPrice)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Giá khách trả, đã gồm phí sàn
          </p>
        </div>

        <dl className="flex-1 grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5" /> Khu du lịch
            </dt>
            <dd className="font-semibold text-slate-800 truncate mt-0.5">
              <EntityNewTabLink type="kdl" slug={kdlSlug} label={kdlTen || 'Khu du lịch'} className="text-sm" />
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1">
              <Ticket className="w-3.5 h-3.5" /> Sức chứa
            </dt>
            <dd className="font-bold text-slate-800 mt-0.5 tabular-nums">
              {maxTickets ? `${maxTickets} vé / ngày` : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Khung giờ
            </dt>
            <dd className="font-bold text-slate-800 mt-0.5 tabular-nums">
              {shiftCount} ca phục vụ
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> Phân loại
            </dt>
            <dd className="font-semibold text-slate-800 mt-0.5 truncate">
              {categoryLabel || '—'}
            </dd>
          </div>
        </dl>
      </div>

      <div className="bg-slate-50 border-t border-slate-200/80 px-4 py-1.5 text-[11px] text-slate-600">
        Chọn đối tượng vé và xem <strong>Bảng giá &amp; Lịch vé 14 ngày</strong> ở bên dưới để tra cứu mức giá và số vé còn trống theo từng khung giờ.
      </div>
    </section>
  );
}
