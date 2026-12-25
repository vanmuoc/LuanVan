import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { usePublicExplore } from '../../hooks/usePublicExplore';
import { useExploreOptions, useXaOptions } from '../../hooks/usePublicHome';
import { ExploreFilterBar } from '../../components/kh/ExploreFilterBar';
import { ExplorePagination } from '../../components/kh/ExplorePagination';
import { ProductCard } from '../../components/kh/ProductCard';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { ROUTES } from '../../constants/routes';

/** Khám phá toàn sàn Dịch vụ du lịch đã được Sàn duyệt. */
export default function DichVuListPage() {
  const { items, meta, page, setPage, filters, updateFilters, resetFilters, loading, error, reload } =
    usePublicExplore('dich-vu');
  const { options } = useExploreOptions();
  const { xa } = useXaOptions(filters.th_ma);

  return (
    <div className="py-6 space-y-4">
      <header className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wide text-ocean-700 inline-flex items-center gap-1.5">
          <Ticket className="w-4 h-4" />
          Khám phá toàn sàn
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Dịch vụ du lịch</h1>
        <p className="text-sm text-slate-600">
          Chỉ hiển thị dịch vụ đã được Sàn duyệt. Xem thêm{' '}
          <Link to={ROUTES.DTQ_LIST} className="font-semibold text-brand-700 hover:underline">điểm tham quan</Link> và{' '}
          <Link to={ROUTES.KDL_LIST} className="font-semibold text-brand-700 hover:underline">khu du lịch</Link>.
        </p>
      </header>

      <ExploreFilterBar
        kind="dich-vu"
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
          icon={Ticket}
          title="Chưa có dịch vụ phù hợp"
          description="Thử đổi khoảng giá, ngành dịch vụ hoặc ngày còn vé để xem thêm kết quả."
        />
      ) : (
        <>
          <p className="text-xs font-semibold text-slate-500">{meta?.total || 0} dịch vụ phù hợp</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((dv) => (
              <ProductCard key={dv.dvkdl_ma} kind="dich-vu" item={dv} />
            ))}
          </div>
          <ExplorePagination meta={meta} page={page} onPage={setPage} />
        </>
      )}
    </div>
  );
}
