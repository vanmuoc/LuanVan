import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Landmark, Plus, Send, Tags } from 'lucide-react';
import { useKdlDtq } from '../../hooks/useKdlDtq';
import { useKdlProductReadiness } from '../../hooks/useKdlProductReadiness';
import { useProductSchedule } from '../../hooks/useProductSchedule';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { ROUTES } from '../../constants/routes';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { CrudTable } from '../../components/common/CrudTable';
import { ListFooter } from '../../components/common/ListFooter';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { PriceMatrixModal } from '../../components/kdl/PriceMatrixModal';
import { DailyStockBatchModal } from '../../components/kdl/DailyStockBatchModal';
import { PriceStockScheduleModal } from '../../components/kdl/PriceStockScheduleModal';
import { ProductReadinessModal } from '../../components/kdl/ProductReadinessModal';

const STATUS = {
  CHUA_GUI_DUYET: ['Chưa gửi duyệt', 'bg-slate-100 text-slate-600'],
  CHUA_DUYET: ['Chờ Sàn duyệt', 'bg-amber-100 text-amber-700'],
  DA_DUYET: ['Đã duyệt', 'bg-emerald-100 text-emerald-700'],
  DA_TU_CHOI: ['Bị từ chối', 'bg-rose-100 text-rose-700'],
  DINH_CHI: ['Đình chỉ', 'bg-rose-100 text-rose-700'],
};

function StatusBadge({ code, label }) {
  const [text, cls] = STATUS[code] || [label || 'Chưa gửi duyệt', 'bg-slate-100 text-slate-600'];
  return <span className={`inline-block px-2 py-1 rounded-lg text-xs font-semibold ${cls}`}>{text}</span>;
}

const COLUMNS = [
  { key: 'dtq_ten', label: 'Tên điểm tham quan', render: (r) => <EntityNewTabLink type="diem-tham-quan" slug={r.dtq_slug} label={r.dtq_ten} /> },
  { key: 'dmdtq_ten', label: 'Danh mục' },
  { key: 'kdv_ten', label: 'Khu dịch vụ' },
  { key: 'ndv_ten', label: 'Ngành dịch vụ' },
  { key: 'dtq_sovetoidatrongngay', label: 'Vé tối đa/ngày' },
  { key: 'so_anh', label: 'Ảnh' },
  { key: 'ttduyet_ma', label: 'Trạng thái', render: (r) => <StatusBadge code={r.ttduyet_ma} label={r.ttduyet_ten} /> },
];

const BTN_ICON = 'touch-target p-2 rounded-lg text-slate-600 hover:bg-slate-100';

export default function KdlDiemThamQuanPage() {
  const dtq = useKdlDtq();
  const { items, loading, error, reload, options, loadOptions, loadDetail, remove, addGia, addTon, listTon, updateSoVeToiDa, submitForReview } = dtq;
  const navigate = useNavigate();
  const toast = useToast();
  const sched = useProductSchedule({ idKey: 'dtq_ma', loadDetail, listTon, addGia, addTon, updateSoVeToiDa });
  const readiness = useKdlProductReadiness();

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitTarget, setSubmitTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [readinessOpen, setReadinessOpen] = useState(false);
  const [readinessMode, setReadinessMode] = useState('create');
  const [readinessMa, setReadinessMa] = useState(null);

  useEffect(() => {
    loadOptions().catch((err) => toast.error(toApiError(err).message));
  }, [loadOptions, toast]);

  const openForm = async (item) => {
    if (item) { navigate(`${ROUTES.KDL_DIEM_THAM_QUAN}/${encodeURIComponent(item.dtq_ma)}/chinh-sua`); return; }
    try {
      const data = await readiness.check({ loai: 'dtq' });
      if (data.co_the_gui_duyet) { navigate(ROUTES.KDL_DTQ_NEW); return; }
      setReadinessMode('create');
      setReadinessMa(null);
      setReadinessOpen(true);
    } catch (err) {
      // Không chặn oan khi preflight lỗi mạng: validator phía server vẫn bảo vệ.
      toast.error(toApiError(err).message);
      navigate(ROUTES.KDL_DTQ_NEW);
    }
  };

  const openSubmitGate = async (item) => {
    try {
      const data = await readiness.check({ loai: 'dtq', ma: item.dtq_ma });
      if (data.co_the_gui_duyet) { setSubmitTarget(item); return; }
      setReadinessMode('submit');
      setReadinessMa(item.dtq_ma);
      setReadinessOpen(true);
    } catch (err) {
      toast.error(toApiError(err).message);
      setSubmitTarget(item);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      toast.success((await remove(deleteTarget.dtq_ma)) || 'Đã xóa điểm tham quan');
      setDeleteTarget(null);
    } catch (err) { toast.error(toApiError(err).message); }
    finally { setDeleting(false); }
  };

  const handleSubmitReview = async () => {
    setSubmitting(true);
    try {
      const res = await submitForReview(submitTarget.dtq_ma);
      toast.success(res?.message || 'Đã gửi yêu cầu duyệt tới Sàn');
      setSubmitTarget(null);
    } catch (err) { toast.error(toApiError(err).message); }
    finally { setSubmitting(false); }
  };

  if (loading && items.length === 0) return <PageSkeleton rows={5} />;
  if (error && items.length === 0) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Landmark className="w-6 h-6 text-brand-700" />
            <span>Quản lý Điểm tham quan, Lịch giá &amp; Tồn vé</span>
          </h1>
          <p className="text-sm text-slate-500">
            Bấm nút <strong>Lịch giá</strong> trên từng điểm tham quan để xem bảng giá theo khung giờ, thực nhận sau phí sàn và mở bán tồn vé ngày.
          </p>
        </div>
        <button type="button" onClick={() => openForm(null)} className="touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold">
          <Plus className="w-4 h-4" /><span>Thêm điểm tham quan</span>
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Landmark} title="Chưa có điểm tham quan nào" description="Thêm điểm tham quan đầu tiên để thiết lập lịch giá, mở tồn vé và gửi Sàn duyệt." />
      ) : (
        <>
          <CrudTable
            items={items}
            columns={COLUMNS}
            idKey="dtq_ma"
            onEdit={openForm}
            onDelete={setDeleteTarget}
            rowActions={(item) => (
              <>
                <button
                  type="button"
                  onClick={() => sched.openSchedule(item).catch((e) => toast.error(toApiError(e).message))}
                  className="touch-target inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ocean-50 text-ocean-700 hover:bg-ocean-100 text-xs font-bold mr-1"
                  title="Xem Lịch giá & Tồn vé trực quan theo khung giờ"
                >
                  <CalendarDays className="w-3.5 h-3.5" /> Lịch giá
                </button>
                <button type="button" onClick={() => sched.openPriceDirect(item).catch((e) => toast.error(toApiError(e).message))} className={BTN_ICON} title="Đặt nhanh ma trận giá">
                  <Tags className="w-4 h-4" />
                </button>
                {['CHUA_GUI_DUYET', 'DA_TU_CHOI'].includes(item.ttduyet_ma) && (
                  <button type="button" onClick={() => openSubmitGate(item)} className={BTN_ICON} title="Gửi Sàn duyệt">
                    <Send className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          />
          <ListFooter
            sentinelRef={dtq.sentinelRef}
            page={dtq.page}
            pageSize={dtq.pageSize}
            meta={dtq.meta}
            shown={items.length}
            loadingMore={dtq.loadingMore}
            hasMore={dtq.hasMore}
            error={items.length > 0 ? error : null}
            onPageSize={dtq.setPageSize}
            onGoto={dtq.goToPage}
            onRetry={dtq.loadMore}
            unit="điểm tham quan"
          />
        </>
      )}

      <PriceStockScheduleModal
        open={sched.scheduleOpen} detail={sched.target} options={options}
        startDate={sched.startDate} dayCount={sched.dayCount} tonList={sched.tonList} tonLoading={sched.tonLoading}
        onClose={sched.closeSchedule}
        onChangeWindow={(s, c) => sched.changeWindow(s, c).catch((e) => toast.error(toApiError(e).message))}
        onOpenPriceMatrix={() => sched.setPriceOpen(true)}
        onOpenStockBatch={(pf) => { sched.setStockPrefill(pf || null); sched.setStockOpen(true); }}
        onUpdateMax={(nextMax) => sched.submitMax(nextMax).then(() => toast.success('Đã cập nhật số vé tối đa và đồng bộ tồn từ hiện tại về sau')).catch((e) => toast.error(toApiError(e).message))}
      />

      <PriceMatrixModal
        open={sched.priceOpen} detail={sched.target} options={options}
        onClose={() => sched.setPriceOpen(false)}
        onSubmit={async (payload) => { await sched.submitGia(payload); toast.success('Đã cập nhật mức giá mới'); }}
      />

      <DailyStockBatchModal
        open={sched.stockOpen} detail={sched.target} options={options} prefill={sched.stockPrefill}
        onClose={() => sched.setStockOpen(false)}
        onSubmit={async (payload) => { const res = await sched.submitTon(payload); toast.success(res?.message || 'Đã lưu lịch mở bán'); }}
      />

      <ConfirmDialog open={Boolean(deleteTarget)} title="Xóa điểm tham quan" message={`Bạn có chắc muốn xóa "${deleteTarget?.dtq_ten || ''}"?`} loading={deleting} onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
      <ConfirmDialog open={Boolean(submitTarget)} title="Gửi Sàn duyệt điểm tham quan" message={`Gửi "${submitTarget?.dtq_ten || ''}" tới Sàn kiểm duyệt?`} confirmLabel="Gửi duyệt" danger={false} loading={submitting} onCancel={() => setSubmitTarget(null)} onConfirm={handleSubmitReview} />

      <ProductReadinessModal
        open={readinessOpen}
        title={readinessMode === 'submit' ? 'Điều kiện gửi duyệt điểm tham quan' : 'Điều kiện tạo điểm tham quan'}
        data={readiness.data}
        loading={readiness.loading}
        error={readiness.error}
        onClose={() => setReadinessOpen(false)}
        onRetry={() => readiness.check({ loai: 'dtq', ma: readinessMa }).catch(() => {})}
        onProceed={readinessMode === 'create' && readiness.data?.co_the_tao_nhap
          ? () => { setReadinessOpen(false); navigate(ROUTES.KDL_DTQ_NEW); }
          : undefined}
        proceedLabel="Vẫn tạo nháp"
      />
    </div>
  );
}
