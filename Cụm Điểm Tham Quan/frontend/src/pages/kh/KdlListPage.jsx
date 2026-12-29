import { Link } from 'react-router-dom';
import { Compass, MapPin } from 'lucide-react';
import { usePublicExplore } from '../../hooks/usePublicExplore';
import { useExploreOptions, useXaOptions } from '../../hooks/usePublicHome';
import { ExploreFilterBar } from '../../components/kh/ExploreFilterBar';
import { ExplorePagination } from '../../components/kh/ExplorePagination';
import { KdlCard } from '../../components/kh/KdlCard';
import { KdlClusterMapView } from '../../components/kh/KdlClusterMapView';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { ROUTES } from '../../constants/routes';

/** [KH-04] Khám phá toàn bộ Khu du lịch đang hoạt động trên Sàn. */
export default function KdlListPage() {
  const { items, meta, page, pageSize, setPage, setPageSize, filters, updateFilters, resetFilters, loading, error, reload } =
    usePublicExplore('khu-du-lich');
  const { options } = useExploreOptions();
  const { xa } = useXaOptions(filters.th_ma);

  return (
    <div className="py-6 space-y-4">
      <header className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wide text-brand-700 inline-flex items-center gap-1.5">
          <Compass className="w-4 h-4" />
          Khám phá toàn sàn
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Khu du lịch trên Sàn</h1>
        <p className="text-sm text-slate-600">
          Tìm theo tỉnh thành, xã phường hoặc xem{' '}
          <Link to={ROUTES.DICH_VU_LIST} className="font-semibold text-brand-700 hover:underline">dịch vụ</Link> và{' '}
          <Link to={ROUTES.DTQ_LIST} className="font-semibold text-brand-700 hover:underline">điểm tham quan</Link> đang mở bán.
        </p>
      </header>

      <ExploreFilterBar
        kind="khu-du-lich"
        filters={filters}
        onChange={updateFilters}
        onReset={resetFilters}
        options={options}
        wardOptions={xa}
      />

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <PageSkeleton rows={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="Chưa có khu du lịch phù hợp"
          description="Thử xóa bớt bộ lọc hoặc chọn tỉnh thành khác để xem thêm kết quả."
        />
      ) : (
        <>
          <p className="text-xs font-semibold text-slate-500">{meta?.total || 0} khu du lịch phù hợp</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((kdl) => (
              <KdlCard key={kdl.kdl_ma} kdl={kdl} />
            ))}
          </div>
          <ExplorePagination meta={meta} page={page} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} />
          <section className="space-y-2 pt-2">
            <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <MapPin className="w-4 h-4 text-brand-700" />
              Vị trí kết quả trên bản đồ
            </h2>
            <KdlClusterMapView pins={items} />
          </section>
        </>
      )}
    </div>
  );
}
