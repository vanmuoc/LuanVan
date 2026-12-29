import { useMemo } from 'react';
import { Clock, Eye, FileText, ShoppingBag, ThumbsUp, Ticket } from 'lucide-react';
import { PreviewModeBanner } from './PreviewModeBanner';
import { CancelPolicyCard } from './CancelPolicyCard';
import { MediaGalleryViewer } from './MediaGalleryViewer';
import { PublicPriceScheduleBox } from './PublicPriceScheduleBox';
import { ProductDetailSummaryBar } from './ProductDetailSummaryBar';
import { calcShiftDurationLabel, formatShiftRange } from '../../utils/priceScheduleUtils';

const FIELDS = {
  'dich-vu': {
    label: 'Dịch vụ',
    name: 'dvkdl_ten', desc: 'dvkdl_mota', max: 'dvkdl_sovetoidatrongngay',
    views: 'dvkdl_luotxem', likes: 'dvkdl_luotthich', buys: 'dvkdl_luotmua',
    group: 'dmdvkdl_ten', sub: 'ldvkql_ten', slug: 'dvkdl_slug',
  },
  'diem-tham-quan': {
    label: 'Điểm tham quan',
    name: 'dtq_ten', desc: 'dtq_mota', max: 'dtq_sovetoidatrongngay',
    views: 'dtq_luotxem', likes: 'dtq_luotthich', buys: 'dtq_luotmua',
    group: 'dmdtq_ten', sub: 'kdv_ten', slug: 'dtq_slug',
  },
};

function StatChip({ icon: Icon, label, value }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 tabular-nums">
      <Icon className="w-3.5 h-3.5 text-brand-700" />
      <strong className="text-slate-900">{value ?? 0}</strong>
      <span>{label}</span>
    </span>
  );
}

/** Khối chi tiết công khai bố cục 2 cột dùng chung cho Dịch vụ, Điểm tham quan & Live Preview KDL. */
export function ProductDetailView({ kind, data, onPickTicket }) {
  const cfg = FIELDS[kind];
  const minPrice = useMemo(() => {
    const prices = (data?.bang_gia || []).map((g) => Number(g.gia)).filter((n) => Number.isFinite(n));
    return prices.length > 0 ? Math.min(...prices) : null;
  }, [data?.bang_gia]);

  if (!cfg || !data) return null;
  const shifts = data.khung_gio || [];

  return (
    <article className="space-y-5">
      {data.is_preview && <PreviewModeBanner lyDo={data.ly_do} />}

      <ProductDetailSummaryBar
        minPrice={minPrice}
        kdlTen={data.kdl_ten}
        kdlSlug={data.kdl_slug}
        maxTickets={data[cfg.max]}
        shiftCount={shifts.length}
        categoryLabel={data[cfg.group] || cfg.label}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4 min-w-0">
          <header className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-800 font-bold">{cfg.label}</span>
              {data[cfg.group] && <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">{data[cfg.group]}</span>}
              {data[cfg.sub] && <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">{data[cfg.sub]}</span>}
              {data.ndv_ten && <span className="px-2.5 py-1 rounded-full bg-ocean-50 text-ocean-800 font-medium">{data.ndv_ten}</span>}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {data[cfg.name]}
            </h1>
            <div className="flex flex-wrap gap-2">
              <StatChip icon={Eye} label="lượt xem" value={data[cfg.views]} />
              <StatChip icon={ThumbsUp} label="lượt thích" value={data[cfg.likes]} />
              <StatChip icon={ShoppingBag} label="lượt đặt" value={data[cfg.buys]} />
              <StatChip icon={Ticket} label="vé/ngày" value={data[cfg.max]} />
            </div>
          </header>

          <MediaGalleryViewer images={data.hinh_anh || []} videos={data.video || []} name={data[cfg.name]} />
        </div>

        <aside className="lg:col-span-5 space-y-4 min-w-0">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-700" />
              Giới thiệu
            </h2>
            {data[cfg.desc] ? (
              <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line max-w-reading">{data[cfg.desc]}</p>
            ) : (
              <p className="text-sm text-slate-400 italic">Chưa có mô tả chi tiết cho {cfg.label.toLowerCase()} này.</p>
            )}
          </section>

          <CancelPolicyCard
            policy={data.chinh_sach_huy}
            kdlTen={data.kdl_ten}
            kdlSlug={data.kdl_slug}
          />

          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-700" />
                Khung giờ phục vụ
              </h2>
              <span className="text-xs font-semibold text-slate-400">{shifts.length} ca</span>
            </div>
            {shifts.length === 0 ? (
              <p className="text-sm text-slate-500">Chưa cấu hình khung giờ phục vụ.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {shifts.map((g) => {
                  const dur = calcShiftDurationLabel(g.batdau, g.ketthuc);
                  return (
                    <div key={g.ma} className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{g.ten}</p>
                        <p className="text-xs font-medium text-slate-500 tabular-nums">{formatShiftRange(g.batdau, g.ketthuc)}</p>
                      </div>
                      {dur && (
                        <span className="shrink-0 rounded-lg bg-brand-100 text-brand-800 px-2 py-0.5 text-[11px] font-extrabold">
                          {dur}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </aside>
      </div>

      <PublicPriceScheduleBox
        khungGio={shifts}
        bangGia={data.bang_gia || []}
        tonNgay={data.ton_ngay || []}
        onPickTicket={!data.is_preview && typeof onPickTicket === 'function' ? onPickTicket : undefined}
      />
    </article>
  );
}
