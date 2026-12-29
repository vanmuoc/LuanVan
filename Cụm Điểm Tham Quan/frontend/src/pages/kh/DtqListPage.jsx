import { Link } from 'react-router-dom';
import { MapPinned } from 'lucide-react';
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

/** Khám phá toàn sàn Điểm tham quan đã được Sàn duyệt. */
export default function DtqListPage() {
  const { items, meta, page, pageSize, setPage, setPageSize, filters, updateFilters, resetFilters, loading, error, reload } =
    usePublicExplore('diem-tham-quan');
  const { options } = useExploreOptions();
  const { xa } = useXaOptions(filters.th_ma);

  return (
    <div className="py-5 sm:py-6 space-y-4">
      <ProductHeroSearch
        eyebrow="Khám phá toàn sàn"
        title="Khám phá điểm tham quan nổi bật"
        subtitle="Giá hiển thị là giá khách trả. Chọn ngày để lọc điểm còn vé mở bán."
        kind="diem-tham-quan"
        filters={filters}
        onChange={updateFilters}
        onReset={resetFilters}
        options={options}
        wardOptions={xa}
        footerNote={
          <>
            Xem thêm{' '}
            <Link to={ROUTES.DICH_VU_LIST} className="font-bold underline hover:text-white">dịch vụ du lịch</Link> và{' '}
            <Link to={ROUTES.KDL_LIST} className="font-bold underline hover:text-white">khu du lịch</Link>.
          </>
        }
      />

      <ActiveFilterChips
        kind="diem-tham-quan"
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
          icon={MapPinned}
          title="Chưa có điểm tham quan phù hợp"
          description="Thử đổi khoảng giá, ngành dịch vụ hoặc ngày còn vé để xem thêm kết quả."
          action={
            <button type="button" onClick={resetFilters} className="touch-target px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Xem tất cả điểm tham quan
            </button>
          }
        />
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Điểm tham quan đang mở bán</h2>
            <p className="text-sm font-semibold text-slate-500 tabular-nums">{meta?.total || 0} điểm tham quan phù hợp</p>
          </div>
          <div className={GRID_CLS}>
            {items.map((dtq) => (
              <ProductCard key={dtq.dtq_ma} kind="diem-tham-quan" item={dtq} />
            ))}
          </div>
          <ExplorePagination meta={meta} page={page} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} />
        </section>
      )}
    </div>
  );
}
