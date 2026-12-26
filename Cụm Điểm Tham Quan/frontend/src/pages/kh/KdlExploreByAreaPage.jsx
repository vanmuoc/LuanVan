import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BookmarkCheck, BookmarkPlus, ChevronLeft, Compass, Layers, MapPin, Ticket, TicketPercent } from 'lucide-react';
import { useKdlExplore } from '../../hooks/useKdlExplore';
import { useExploreOptions } from '../../hooks/usePublicHome';
import { useKhVouchers } from '../../hooks/useKhVouchers';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ProductCard } from '../../components/kh/ProductCard';
import { KdlAreaFilterBar } from '../../components/kh/KdlAreaFilterBar';
import { VoucherTicketCard } from '../../components/common/VoucherTicketCard';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { ROUTES } from '../../constants/routes';

/** [KH-18] Khám phá Dịch vụ & Điểm tham quan của một Khu du lịch kèm Voucher riêng & Bộ lọc Drawer. */
export default function KdlExploreByAreaPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { data, filters, updateFilters, resetFilters, loading, error, reload } = useKdlExplore(slug);
  const { options } = useExploreOptions();
  const vouchers = useKhVouchers(slug);
  const [tab, setTab] = useState('tat-ca');

  const kdl = data?.khu_du_lich;
  const dichVu = data?.dich_vu || [];
  const diemThamQuan = data?.diem_tham_quan || [];
  const kdlVouchers = vouchers.data?.kdl || [];

  const handleSaveVoucher = async (item) => {
    try {
      const res = await vouchers.toggleSave(item);
      if (res?.needsLogin) {
        toast.info('Vui lòng đăng nhập tài khoản Khách hàng để lưu mã giảm giá');
        navigate(ROUTES.KH_LOGIN, { state: { from: location } });
        return;
      }
      toast.success(res?.saved ? 'Đã lưu mã ưu đãi vào kho của bạn' : 'Đã bỏ lưu mã ưu đãi');
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  };

  const tabItems = [
    { id: 'tat-ca', label: `Tất cả (${dichVu.length + diemThamQuan.length})`, icon: Layers },
    { id: 'dich-vu', label: `Dịch vụ (${dichVu.length})`, icon: Ticket },
    { id: 'diem-tham-quan', label: `Điểm tham quan (${diemThamQuan.length})`, icon: MapPin },
  ];

  return (
    <div className="py-4 sm:py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to={ROUTES.KDL_LIST} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-brand-700">
          <ChevronLeft className="w-4 h-4" />
          Danh sách khu du lịch
        </Link>
        {kdl && (
          <Link to={`/khu-du-lich/${encodeURIComponent(slug)}`} className="text-sm font-semibold text-brand-700 hover:underline">
            Xem giới thiệu &amp; album Khu du lịch →
          </Link>
        )}
      </div>

      <header className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-1.5 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wide text-brand-700 inline-flex items-center gap-1.5">
          <Compass className="w-4 h-4" />
          Khám phá theo khu du lịch
        </p>
        {kdl ? (
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            <EntityNewTabLink type="kdl" slug={kdl.kdl_slug} label={kdl.kdl_ten} showIcon={false} />
          </h1>
        ) : (
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Dịch vụ &amp; điểm tham quan</h1>
        )}
        {kdl && (
          <p className="text-sm text-slate-600 inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-brand-700 shrink-0" />
            <span>{[kdl.dc_mota, kdl.xa_ten, kdl.th_ten].filter(Boolean).join(', ')}</span>
          </p>
        )}
      </header>

      {kdlVouchers.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <TicketPercent className="w-4 h-4 text-accent-500" />
            <span>Mã ưu đãi đang mở của Khu du lịch ({kdlVouchers.length})</span>
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {kdlVouchers.map((v) => (
              <VoucherTicketCard key={v.voucher_token} voucher={v}>
                <button
                  type="button"
                  onClick={() => handleSaveVoucher(v)}
                  disabled={vouchers.busyKey === v.voucher_token}
                  className={`touch-target inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                    v.da_luu
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      : 'border-accent-500 bg-accent-500 text-white hover:bg-accent-600'
                  }`}
                >
                  {v.da_luu ? <BookmarkCheck className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
                  <span>{v.da_luu ? 'Đã lưu' : 'Lưu mã'}</span>
                </button>
              </VoucherTicketCard>
            ))}
          </div>
        </section>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabItems.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`touch-target inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border shrink-0 transition ${
                tab === t.id ? 'bg-brand-700 text-white border-brand-700 shadow-sm' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <KdlAreaFilterBar
        tab={tab}
        data={data}
        options={options}
        filters={filters}
        onChange={updateFilters}
        onReset={() => { resetFilters(); setTab('tat-ca'); }}
      />

      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : loading ? (
        <PageSkeleton rows={4} />
      ) : tab === 'tat-ca' ? (
        dichVu.length + diemThamQuan.length === 0 ? (
          <EmptyState icon={Layers} title="Chưa có sản phẩm phù hợp" description="Khu du lịch chưa có dịch vụ hoặc điểm tham quan nào khớp bộ lọc." />
        ) : (
          <div className="space-y-6">
            {dichVu.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-brand-700" /> Dịch vụ ({dichVu.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                  {dichVu.map((item) => <ProductCard key={item.dvkdl_ma} kind="dich-vu" item={item} />)}
                </div>
              </section>
            )}
            {diemThamQuan.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-ocean-700" /> Điểm tham quan ({diemThamQuan.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                  {diemThamQuan.map((item) => <ProductCard key={item.dtq_ma} kind="diem-tham-quan" item={item} />)}
                </div>
              </section>
            )}
          </div>
        )
      ) : (tab === 'dich-vu' ? dichVu : diemThamQuan).length === 0 ? (
        <EmptyState
          icon={tab === 'dich-vu' ? Ticket : MapPin}
          title={tab === 'dich-vu' ? 'Chưa có dịch vụ phù hợp' : 'Chưa có điểm tham quan phù hợp'}
          description="Thử xóa bớt điều kiện lọc để xem thêm kết quả của Khu du lịch."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {(tab === 'dich-vu' ? dichVu : diemThamQuan).map((item) => (
            <ProductCard key={item.dvkdl_ma || item.dtq_ma} kind={tab} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
