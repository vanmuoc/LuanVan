import { useParams, Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { useEntityDetail } from '../../hooks/useEntityDetail';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { ProductDetailView } from '../../components/common/ProductDetailView';
import { ROUTES } from '../../constants/routes';

export default function KhDtqDetailPage() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useEntityDetail('diem-tham-quan', slug);

  return (
    <div className="py-6 space-y-4">
      <Link to={ROUTES.DTQ_LIST} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-brand-700">
        <ChevronLeft className="w-4 h-4" />
        Danh sách điểm tham quan
      </Link>
      {loading ? (
        <PageSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : (
        <ProductDetailView kind="diem-tham-quan" data={data} />
      )}
    </div>
  );
}
