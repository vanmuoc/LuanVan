import { ExternalLink, MapPin, Star, Users } from 'lucide-react';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { resolveMediaUrl } from '../../utils/formatters';
import { resolveGoogleMapsUrl } from '../../utils/googleMaps';

/** Thẻ Khu du lịch dùng cho Trang chủ & danh sách Khám phá toàn sàn. */
export function KdlCard({ kdl }) {
  const cover = resolveMediaUrl(kdl.anh_bia);
  const rating = Number(kdl.kdl_danhgia) || 0;
  const mapUrl = resolveGoogleMapsUrl(kdl.dc_gps);
  return (
    <article className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
      <div className="aspect-[16/10] bg-gradient-to-br from-brand-100 to-ocean-100 overflow-hidden">
        {cover ? (
          <img src={cover} alt={kdl.kdl_ten} loading="lazy" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-brand-700 text-sm font-semibold">
            Chưa có ảnh bìa
          </div>
        )}
      </div>
      <div className="p-4 flex flex-col gap-2 flex-1">
        <EntityNewTabLink type="kdl" slug={kdl.kdl_slug} label={kdl.kdl_ten} className="text-base font-bold text-slate-900 line-clamp-2" />
        <p className="text-xs text-slate-500 inline-flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{kdl.xa_ten}, {kdl.th_ten}</span>
        </p>
        {kdl.kdl_mota && <p className="text-sm text-slate-600 line-clamp-2">{kdl.kdl_mota}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1 text-amber-600">
            <Star className="w-3.5 h-3.5" />
            {rating > 0 ? rating.toFixed(2) : 'Chưa có ĐG'}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {Number(kdl.kdl_theodoi) || 0} theo dõi
          </span>
          {mapUrl && (
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto inline-flex items-center gap-1 text-brand-700 hover:underline"
            >
              <span>Google Maps</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
