import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellOff, Heart, HeartOff } from 'lucide-react';
import { useKhFavorites } from '../../hooks/useKhFavorites';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { ListFooter } from '../../components/common/ListFooter';
import { ProductCard } from '../../components/kh/ProductCard';
import { KdlCard } from '../../components/kh/KdlCard';
import { ROUTES } from '../../constants/routes';

const TABS = [
  { key: 'dich_vu', type: 'dich-vu', kind: 'dich-vu', slugKey: 'dvkdl_slug', label: 'Dịch vụ đã thích', icon: Heart, to: ROUTES.DICH_VU_LIST },
  { key: 'diem_tham_quan', type: 'diem-tham-quan', kind: 'diem-tham-quan', slugKey: 'dtq_slug', label: 'Điểm tham quan đã thích', icon: Heart, to: ROUTES.DTQ_LIST },
  { key: 'khu_du_lich', type: 'khu-du-lich', kind: 'kdl', slugKey: 'kdl_slug', label: 'KDL đang theo dõi', icon: Bell, to: ROUTES.KDL_LIST },
];

export default function KhFavoritesPage() {
  const favorites = useKhFavorites();
  const toast = useToast();
  const [pendingKey, setPendingKey] = useState(null);
  const current = TABS.find((item) => item.key === favorites.tab) || TABS[0];
  const isFollow = current.type === 'khu-du-lich';
  const items = favorites.items || [];
  const firstLoad = favorites.loading && items.length === 0;

  const handleRemove = async (item) => {
    setPendingKey(item[current.slugKey]);
    try {
      await favorites.remove(current.type, item[current.slugKey]);
      toast.success(isFollow ? 'Đã bỏ theo dõi khu du lịch' : 'Đã bỏ khỏi mục Yêu thích');
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setPendingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          Yêu thích &amp; Khu du lịch đang theo dõi
        </h1>
        <p className="text-sm text-slate-500">
          Danh sách được đồng bộ theo lượt thích thực tế trên hệ thống - bỏ mục nào thì bộ đếm của mục đó giảm ngay.
        </p>
      </header>

      <div className="inline-flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = item.key === favorites.tab;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => favorites.setTab(item.key)}
              className={`touch-target inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition ${
                active ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              <span className={`text-xs font-bold ${active ? 'text-white/85' : 'text-slate-400'}`}>
                {favorites.counts[item.key] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {firstLoad ? (
        <PageSkeleton rows={4} />
      ) : favorites.error && items.length === 0 ? (
        <ErrorState message={favorites.error.message} onRetry={favorites.reload} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={current.icon}
          title={isFollow ? 'Chưa theo dõi khu du lịch nào' : 'Chưa lưu mục yêu thích nào'}
          description={
            isFollow
              ? 'Nhấn nút Theo dõi trên trang chi tiết KDL để nhận thông báo ưu đãi mới từ KDL đó.'
              : 'Nhấn nút Thích trên trang chi tiết dịch vụ hoặc điểm tham quan để lưu lại xem sau.'
          }
          action={
            <Link
              to={current.to}
              className="touch-target inline-flex items-center px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold"
            >
              Khám phá ngay
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((item) => (
            <div key={`${current.key}_${item[current.slugKey]}`} className="relative">
              {current.kind === 'kdl' ? <KdlCard kdl={item} /> : <ProductCard kind={current.kind} item={item} />}
              <button
                type="button"
                onClick={() => handleRemove(item)}
                disabled={pendingKey === item[current.slugKey]}
                title={isFollow ? 'Bỏ theo dõi KDL này' : 'Bỏ thích mục này'}
                aria-label={isFollow ? 'Bỏ theo dõi KDL này' : 'Bỏ thích mục này'}
                className="touch-target absolute top-2 right-2 z-10 inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/95 border border-rose-200 text-rose-600 shadow-sm hover:bg-rose-50 disabled:opacity-60"
              >
                {isFollow ? <BellOff className="w-5 h-5" /> : <HeartOff className="w-5 h-5" />}
              </button>
            </div>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <>
          <div ref={favorites.sentinelRef} aria-hidden="true" className="h-2" />
          <ListFooter
            page={favorites.page}
            pageSize={favorites.pageSize}
            meta={favorites.meta}
            shown={items.length}
            loadingMore={favorites.loadingMore}
            hasMore={favorites.hasMore}
            error={favorites.error}
            onPageSize={favorites.setPageSize}
            onGoto={favorites.goToPage}
            onRetry={favorites.loadMore}
            unit="mục"
          />
        </>
      )}
    </div>
  );
}
