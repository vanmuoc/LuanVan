import { useState } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { CalendarPlus, ChevronLeft } from 'lucide-react';
import { useEntityDetail } from '../../hooks/useEntityDetail';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { ProductDetailView } from '../../components/common/ProductDetailView';
import { ReviewListSection } from '../../components/common/ReviewListSection';
import { FavoriteToggleButton } from '../../components/kh/FavoriteToggleButton';
import { AddToItineraryModal } from '../../components/kh/AddToItineraryModal';
import { ROUTES } from '../../constants/routes';

export default function KhDtqDetailPage() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from;
  const { data, loading, error, reload } = useEntityDetail('diem-tham-quan', slug);
  const [adding, setAdding] = useState(false);
  const [pickInit, setPickInit] = useState(null);
  const openAddModal = (initial = null) => {
    setPickInit(initial);
    setAdding(true);
  };
  const closeAddModal = () => {
    setAdding(false);
    setPickInit(null);
  };

  return (
    <div className="py-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {from ? (
          <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-brand-700">
            <ChevronLeft className="w-4 h-4" />
            Quay lại
          </button>
        ) : (
          <Link to={ROUTES.DTQ_LIST} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-brand-700">
            <ChevronLeft className="w-4 h-4" />
            Danh sách điểm tham quan
          </Link>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openAddModal()}
            disabled={!data || data.is_preview}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
            title={data?.is_preview ? 'Sản phẩm chưa được duyệt nên chưa thể thêm vào lịch trình' : undefined}
          >
            <CalendarPlus className="w-4 h-4" />
            Thêm vào lịch trình
          </button>
          {data && <FavoriteToggleButton type="diem-tham-quan" slug={slug} count={data.dtq_luotthich} />}
        </div>
      </div>
      {loading ? (
        <PageSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <>
          <ProductDetailView
            kind="diem-tham-quan"
            data={data}
            onPickTicket={(selection) => openAddModal(selection)}
          />
          <ReviewListSection type="diem-tham-quan" slug={slug} />
        </>
      )}

      <AddToItineraryModal
        open={adding}
        onClose={closeAddModal}
        loai="diem-tham-quan"
        productSlug={slug}
        data={data}
        initial={pickInit}
        onAdded={reload}
      />
    </div>
  );
}
