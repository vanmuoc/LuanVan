import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, Compass, FileText } from 'lucide-react';
import { useEntityDetail } from '../../hooks/useEntityDetail';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { MediaGalleryViewer } from '../../components/common/MediaGalleryViewer';
import { CancelPolicyCard } from '../../components/common/CancelPolicyCard';
import { ReviewListSection } from '../../components/common/ReviewListSection';
import { KdlHeroProfileCard } from '../../components/kh/KdlHeroProfileCard';
import { FollowKdlButton } from '../../components/kh/FollowKdlButton';
import { ROUTES } from '../../constants/routes';

export default function KhKdlDetailPage() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useEntityDetail('khu-du-lich', slug);

  return (
    <div className="py-5 sm:py-6 space-y-5">
      <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
        <Link to={ROUTES.KDL_LIST} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
          <ChevronLeft className="w-4 h-4" />
          Danh sách khu du lịch
        </Link>
        {data?.kdl_ten && (
          <>
            <span>/</span>
            <span className="truncate font-semibold text-slate-800">{data.kdl_ten}</span>
          </>
        )}
      </nav>

      {loading ? (
        <PageSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <>
          <article className="space-y-5">
          <KdlHeroProfileCard
            kdl={data}
            inventorySummary="Xem dịch vụ & điểm tham quan"
            actions={
              <>
                <Link
                  to={`/khu-du-lich/${encodeURIComponent(slug)}/kham-pha`}
                  className="touch-target inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold shadow-xs"
                >
                  <Compass className="w-4 h-4" />
                  Khám phá dịch vụ &amp; vé
                </Link>
                <FollowKdlButton slug={slug} count={data.kdl_theodoi ?? 0} />
              </>
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 min-w-0">
              <MediaGalleryViewer images={data.hinh_anh || []} videos={data.video || []} name={data.kdl_ten} />
            </div>
            <aside className="lg:col-span-5 min-w-0 space-y-4">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 shadow-sm">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-brand-700" />
                  Giới thiệu khu du lịch
                </h2>
                {data.kdl_mota ? (
                  <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line max-w-reading">{data.kdl_mota}</p>
                ) : (
                  <p className="text-sm italic text-slate-400">Chưa có mô tả chi tiết cho khu du lịch này.</p>
                )}
              </section>

              <CancelPolicyCard policy={data.chinh_sach_huy} />
            </aside>
          </div>
        </article>
        <ReviewListSection type="khu-du-lich" slug={slug} />
        </>
      )}
    </div>
  );
}
