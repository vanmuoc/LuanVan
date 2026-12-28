import { useMemo } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BookmarkCheck, BookmarkPlus, ChevronLeft, Layers, MapPin, Ticket, TicketPercent } from 'lucide-react';
import { useKdlExplore } from '../../hooks/useKdlExplore';
import { useScrollMemory } from '../../hooks/useScrollMemory';
import { useExploreOptions } from '../../hooks/usePublicHome';
import { useKhVouchers } from '../../hooks/useKhVouchers';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ProductCard } from '../../components/kh/ProductCard';
import { ProductCardSkeleton } from '../../components/common/ProductCardSkeleton';
import { KdlAreaFilterBar } from '../../components/kh/KdlAreaFilterBar';
import { KdlHeroProfileCard } from '../../components/kh/KdlHeroProfileCard';
import { KdlCountChipRow } from '../../components/kh/KdlCountChipRow';
import { FollowKdlButton } from '../../components/kh/FollowKdlButton';
import { VoucherTicketCard } from '../../components/common/VoucherTicketCard';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { ROUTES } from '../../constants/routes';

const GRID_CLS = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4';

/** [KH-18] Trang Hub Khu du lịch: Hero Profile Card + Tab đồng bộ URL + Chip lọc có đếm + Voucher riêng. */
export default function KdlExploreByAreaPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { data, filters, updateFilters, resetFilters, loading, error, reload } = useKdlExplore(slug);
  const { options } = useExploreOptions();
  const vouchers = useKhVouchers(slug);
  useScrollMemory(!loading && Boolean(data));

  const rawTab = searchParams.get('tab');
  const tab = rawTab === 'dich-vu' || rawTab === 'diem-tham-quan' ? rawTab : 'tat-ca';
  const setTab = (next) => {
    const sp = new URLSearchParams(searchParams);
    if (next === 'tat-ca') sp.delete('tab');
    else sp.set('tab', next);
    setSearchParams(sp, { replace: true });
  };

  const kdl = data?.khu_du_lich;
  const dichVu = data?.dich_vu || [];
  const diemThamQuan = data?.diem_tham_quan || [];
  const kdlVouchers = vouchers.data?.kdl || [];

  const dmChips = useMemo(() => {
    if (tab === 'dich-vu') {
      const counts = new Map();
      dichVu.forEach((d) => counts.set(d.dmdvkdl_ma, (counts.get(d.dmdvkdl_ma) || 0) + 1));
      return [
        { value: '', label: 'Tất cả danh mục DV', count: dichVu.length },
        ...(data?.danh_muc_dich_vu || []).map((dm) => ({
          value: dm.dmdvkdl_ma,
          label: dm.dmdvkdl_ten,
          count: counts.get(dm.dmdvkdl_ma) || 0,
        })),
      ];
    }
    if (tab === 'diem-tham-quan') {
      const counts = new Map();
      diemThamQuan.forEach((d) => counts.set(d.dmdtq_ma, (counts.get(d.dmdtq_ma) || 0) + 1));
      return [
        { value: '', label: 'Tất cả danh mục DTQ', count: diemThamQuan.length },
        ...(data?.danh_muc_diem_tham_quan || []).map((dm) => ({
          value: dm.dmdtq_ma,
          label: dm.dmdtq_ten,
          count: counts.get(dm.dmdtq_ma) || 0,
        })),
      ];
    }
    return [
      { value: '', label: 'Tất cả khu dịch vụ' },
      ...(data?.khudichvu || []).map((kdv) => ({ value: kdv.kdv_ma, label: kdv.kdv_ten })),
    ];
  }, [tab, data, dichVu, diemThamQuan]);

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

  const activeChipValue = tab === 'dich-vu' ? filters.dmdvkdl_ma : tab === 'diem-tham-quan' ? filters.dmdtq_ma : filters.kdv_ma;
  const onSelectChip = (val) => {
    if (tab === 'dich-vu') updateFilters({ dmdvkdl_ma: val });
    else if (tab === 'diem-tham-quan') updateFilters({ dmdtq_ma: val });
    else updateFilters({ kdv_ma: val });
  };

  return (
    <div className="py-4 sm:py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Đường dẫn" className="flex items-center gap-1.5 text-sm text-slate-500">
          <Link to={ROUTES.KDL_LIST} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
            <ChevronLeft className="w-4 h-4" /> Danh sách khu du lịch
          </Link>
          {kdl && <><span>/</span><span className="truncate font-semibold text-slate-800">{kdl.kdl_ten}</span></>}
        </nav>
        {kdl && (
          <Link to={`/khu-du-lich/${encodeURIComponent(slug)}`} className="text-sm font-semibold text-brand-700 hover:underline">
            Xem giới thiệu &amp; album →
          </Link>
        )}
      </div>

      {kdl ? (
        <KdlHeroProfileCard
          kdl={kdl}
          inventorySummary={`${dichVu.length} dịch vụ · ${diemThamQuan.length} điểm tham quan`}
          actions={<FollowKdlButton slug={slug} count={kdl.kdl_theodoi ?? 0} />}
          titleTo={`/khu-du-lich/${encodeURIComponent(slug)}`}
        />
      ) : loading ? (
        <div className="h-56 w-full animate-pulse rounded-2xl bg-slate-200/80" aria-hidden="true" />
      ) : null}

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
                    v.da_luu ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-accent-500 bg-accent-500 text-white hover:bg-accent-600'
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

      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-3">
        {tabItems.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`touch-target inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold border shrink-0 transition ${
                tab === t.id ? 'bg-brand-700 text-white border-brand-700 shadow-sm' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <KdlCountChipRow
        label={tab === 'tat-ca' ? 'Khu vực' : 'Danh mục'}
        items={dmChips}
        activeValue={activeChipValue}
        onSelect={onSelectChip}
        showCounts={tab !== 'tat-ca'}
      />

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
        <ProductCardSkeleton count={8} gridClassName={GRID_CLS} />
      ) : tab === 'tat-ca' ? (
        dichVu.length + diemThamQuan.length === 0 ? (
          <EmptyState icon={Layers} title="Chưa có sản phẩm phù hợp" description="Khu du lịch chưa có dịch vụ hoặc điểm tham quan nào khớp bộ lọc." />
        ) : (
          <div className="space-y-6">
            {dichVu.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2"><Ticket className="w-5 h-5 text-brand-700" /> Dịch vụ ({dichVu.length})</h2>
                <div className={GRID_CLS}>{dichVu.map((item) => <ProductCard key={item.dvkdl_ma} kind="dich-vu" item={item} openInNewTab={false} />)}</div>
              </section>
            )}
            {diemThamQuan.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2"><MapPin className="w-5 h-5 text-ocean-700" /> Điểm tham quan ({diemThamQuan.length})</h2>
                <div className={GRID_CLS}>{diemThamQuan.map((item) => <ProductCard key={item.dtq_ma} kind="diem-tham-quan" item={item} openInNewTab={false} />)}</div>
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
        <div className={GRID_CLS}>
          {(tab === 'dich-vu' ? dichVu : diemThamQuan).map((item) => (
            <ProductCard key={item.dvkdl_ma || item.dtq_ma} kind={tab} item={item} openInNewTab={false} />
          ))}
        </div>
      )}
    </div>
  );
}
