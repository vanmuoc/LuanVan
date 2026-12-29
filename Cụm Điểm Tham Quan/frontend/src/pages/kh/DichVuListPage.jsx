import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { usePublicExplore } from '../../hooks/usePublicExplore';
import { useExploreOptions, useXaOptions } from '../../hooks/usePublicHome';
import { ProductHeroSearch } from '../../components/kh/ProductHeroSearch';
import { ActiveFilterChips } from '../../components/kh/ActiveFilterChips';
import { ExplorePagination } from '../../components/kh/ExplorePagination';
import { ProductCard } from '../../components/kh/ProductCard';
import { ProductCardSkeleton } from '../../components/common/ProductCardSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { ROUTES } from '../../constants/routes';

const GRID_CLS = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5 gap-4';

/** Khám phá toàn sàn Dịch vụ du lịch đã được Sàn duyệt. */
export default function DichVuListPage() {
  const { items, meta, page, pageSize, setPage, setPageSize, filters, updateFilters, resetFilters, loading, error, reload } =
    usePublicExplore('dich-vu');
  const { options } = useExploreOptions();
  const { xa } = useXaOptions(filters.th_ma);

  return (
    <div className="py-5 sm:py-6 space-y-4">
      <ProductHeroSearch
        eyebrow="Khám phá toàn sàn"
        title="Tìm dịch vụ du lịch cho chuyến đi của bạn"
        subtitle="Giá hiển thị là giá khách trả. Chỉ hiển thị dịch vụ đã được Sàn kiểm duyệt."
        kind="dich-vu"
        filters={filters}
        onChange={updateFilters}
        onReset={resetFilters}
        options={options}
        wardOptions={xa}
        footerNote={
          <>
            Xem thêm{' '}
            <Link to={ROUTES.DTQ_LIST} className="font-bold underline hover:text-white">điểm tham quan</Link> và{' '}
            <Link to={ROUTES.KDL_LIST} className="font-bold underline hover:text-white">khu du lịch</Link>.
          </>
        }
      />

      <ActiveFilterChips
        kind="dich-vu"
        filters={filters}
        options={options}
        wardOptions={xa}
        onChange={updateFilters}
        onReset={resetFilters}
      />

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <ProductCardSkeleton count={8} gridClassName={GRID_CLS} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="Chưa có dịch vụ phù hợp"
          description="Thử đổi khoảng giá, ngành dịch vụ hoặc ngày còn vé để xem thêm kết quả."
          action={
            <button type="button" onClick={resetFilters} className="touch-target px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Xem tất cả dịch vụ
            </button>
          }
        />
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Dịch vụ đang mở bán</h2>
            <p className="text-sm font-semibold text-slate-500 tabular-nums">{meta?.total || 0} dịch vụ phù hợp</p>
          </div>
          <div className={GRID_CLS}>
            {items.map((dv) => (
              <ProductCard key={dv.dvkdl_ma} kind="dich-vu" item={dv} />
            ))}
          </div>
          <ExplorePagination meta={meta} page={page} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} />
        </section>
      )}
    </div>
  );
}
