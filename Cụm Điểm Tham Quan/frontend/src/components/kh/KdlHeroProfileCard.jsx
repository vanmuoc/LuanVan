import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, MapPin, Star, Ticket, Users } from 'lucide-react';
import { resolveMediaUrl } from '../../utils/formatters';
import { resolveGoogleMapsUrl } from '../../utils/googleMaps';

/** Hero Profile Card học từ ChiTietKhachSan.jsx: ảnh bìa lớn + tên chữ trắng + rating pill + dải thumbnail đổi bìa + 4 cột thông tin. */
export function KdlHeroProfileCard({ kdl, inventorySummary, actions, titleTo }) {
  const images = Array.isArray(kdl?.hinh_anh) && kdl.hinh_anh.length > 0
    ? kdl.hinh_anh
    : kdl?.anh_bia
      ? [{ ma: 'cover', link: kdl.anh_bia, ten: kdl.kdl_ten }]
      : [];

  const [selectedLink, setSelectedLink] = useState('');
  const activeLink = images.some((i) => i.link === selectedLink) ? selectedLink : (images[0]?.link || '');
  const address = [kdl?.dc_mota, kdl?.xa_ten, kdl?.th_ten].filter(Boolean).join(', ');
  const mapUrl = resolveGoogleMapsUrl(kdl?.dc_gps);
  const rating = Number(kdl?.kdl_danhgia || 0);
  const followers = Number(kdl?.kdl_theodoi || 0);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="relative h-44 sm:h-60 lg:h-72 bg-gradient-to-br from-brand-700 to-ocean-700 overflow-hidden">
        {activeLink && (
          <img
            src={resolveMediaUrl(activeLink)}
            alt={kdl?.kdl_ten || 'Khu du lịch'}
            className="h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/15 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-100">Khu du lịch</p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white drop-shadow-sm line-clamp-2">
              {titleTo ? (
                <Link to={titleTo} className="hover:underline decoration-white/60 underline-offset-4">
                  {kdl?.kdl_ten || 'Khu du lịch'}
                </Link>
              ) : (
                kdl?.kdl_ten || 'Khu du lịch'
              )}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/60 px-3 py-1.5 text-sm font-bold text-white backdrop-blur-sm">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            {rating > 0 ? `${rating.toFixed(1)}/5` : 'Mới'}
          </span>
        </div>
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto px-4 py-3 border-b border-slate-100 bg-slate-50/70">
          {images.map((img, idx) => {
            const active = img.link === activeLink;
            return (
              <button
                key={img.ma || idx}
                type="button"
                onClick={() => setSelectedLink(img.link)}
                aria-label={`Chọn ảnh bìa ${idx + 1}`}
                aria-pressed={active}
                className={`h-14 w-20 sm:h-16 sm:w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                  active ? 'border-brand-600 ring-2 ring-brand-200' : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <img src={resolveMediaUrl(img.link)} alt={img.ten || `Ảnh ${idx + 1}`} className="h-full w-full object-cover" loading="lazy" />
              </button>
            );
          })}
        </div>
      )}

      <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <dl className="grid flex-1 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> Địa chỉ
            </dt>
            <dd className="mt-0.5 font-medium text-slate-800 line-clamp-2">{address || 'Chưa cập nhật'}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Theo dõi
            </dt>
            <dd className="mt-0.5 font-bold text-slate-800 tabular-nums">{followers} du khách</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1">
              <Ticket className="w-3.5 h-3.5" /> Đang mở bán
            </dt>
            <dd className="mt-0.5 font-bold text-slate-800">{inventorySummary || 'Đang cập nhật'}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1">
              <ExternalLink className="w-3.5 h-3.5" /> Google Maps
            </dt>
            <dd className="mt-0.5">
              {mapUrl ? (
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
                >
                  <span>Xem trên Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-slate-400">Chưa cập nhật bản đồ</span>
              )}
            </dd>
          </div>
        </dl>

        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </section>
  );
}
