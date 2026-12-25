import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, Compass, MapPin, Star, Users } from 'lucide-react';
import { useEntityDetail } from '../../hooks/useEntityDetail';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { MediaGalleryViewer } from '../../components/common/MediaGalleryViewer';
import { FollowKdlButton } from '../../components/kh/FollowKdlButton';
import { ROUTES } from '../../constants/routes';

export default function KhKdlDetailPage() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useEntityDetail('khu-du-lich', slug);

  return (
    <div className="py-6 space-y-4">
      <Link to={ROUTES.KDL_LIST} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-brand-700">
        <ChevronLeft className="w-4 h-4" />
        Danh sách khu du lịch
      </Link>

      {loading ? (
        <PageSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <article className="space-y-6">
          <header className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{data.kdl_ten}</h1>
            <p className="text-sm text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-brand-700" />
                {[data.dc_mota, data.xa_ten, data.th_ten].filter(Boolean).join(', ')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500" />
                Đánh giá {Number(data.kdl_danhgia || 0).toFixed(1)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-slate-500" />
                {data.kdl_theodoi ?? 0} theo dõi
              </span>
            </p>
          </header>

          <MediaGalleryViewer images={data.hinh_anh || []} videos={data.video || []} name={data.kdl_ten} />

          {data.kdl_mota && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900 mb-2">Giới thiệu khu du lịch</h2>
              <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line">{data.kdl_mota}</p>
            </section>
          )}

          <div className="flex flex-wrap gap-3">
            <Link
              to={`/khu-du-lich/${encodeURIComponent(slug)}/kham-pha`}
              className="touch-target inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold"
            >
              <Compass className="w-4 h-4" />
              Khám phá dịch vụ &amp; điểm tham quan
            </Link>
            {data.dc_gps && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.dc_gps)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="touch-target inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
              >
                <MapPin className="w-4 h-4" />
                Mở bản đồ
              </a>
            )}
            <FollowKdlButton slug={slug} count={data.kdl_theodoi ?? 0} />
          </div>
        </article>
      )}
    </div>
  );
}
