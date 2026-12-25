import { Link } from 'react-router-dom';
import { MapPinned } from 'lucide-react';
import { usePublicExplore } from '../../hooks/usePublicExplore';
import { useExploreOptions, useXaOptions } from '../../hooks/usePublicHome';
import { ExploreFilterBar } from '../../components/kh/ExploreFilterBar';
import { ExplorePagination } from '../../components/kh/ExplorePagination';
import { ProductCard } from '../../components/kh/ProductCard';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { ROUTES } from '../../constants/routes';

/** Khám phá toàn sàn Điểm tham quan đã được Sàn duyệt. */
export default function DtqListPage() {
  const { items, meta, page, setPage, filters, updateFilters, resetFilters, loading, error, reload } =
    usePublicExplore('diem-tham-quan');
  const { options } = useExploreOptions();
  const { xa } = useXaOptions(filters.th_ma);

  return (
    <div className="py-6 space-y-4">
      <header className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wide text-accent-600 inline-flex items-center gap-1.5">
          <MapPinned className="w-4 h-4" />
          Khám phá toàn sàn
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Điểm tham quan</h1>
        <p className="text-sm text-slate-600">
          Chỉ hiển thị điểm tham quan đã được Sàn duyệt. Xem thêm{' '}
          <Link to={ROUTES.DICH_VU_LIST} className="font-semibold text-brand-700 hover:underline">dịch vụ</Link> và{' '}
          <Link to={ROUTES.KDL_LIST} className="font-semibold text-brand-700 hover:underline">khu du lịch</Link>.
        </p>
      </header>

      <ExploreFilterBar
        kind="diem-tham-quan"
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
          icon={MapPinned}
          title="Chưa có điểm tham quan phù hợp"
          description="Thử đổi khoảng giá, ngành dịch vụ hoặc ngày còn vé để xem thêm kết quả."
        />
      ) : (
        <>
          <p className="text-xs font-semibold text-slate-500">{meta?.total || 0} điểm tham quan phù hợp</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((dtq) => (
              <ProductCard key={dtq.dtq_ma} kind="diem-tham-quan" item={dtq} />
            ))}
          </div>
          <ExplorePagination meta={meta} page={page} onPage={setPage} />
        </>
      )}
    </div>
  );
}
