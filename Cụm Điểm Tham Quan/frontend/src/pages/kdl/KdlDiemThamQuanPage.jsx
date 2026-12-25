import { useEffect, useState } from 'react';
import { CalendarDays, Landmark, Plus, Send, Tags } from 'lucide-react';
import { useKdlDtq } from '../../hooks/useKdlDtq';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { CrudTable } from '../../components/common/CrudTable';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EntityNewTabLink } from '../../components/common/EntityNewTabLink';
import { ProductFormModal } from '../../components/kdl/ProductFormModal';
import { PriceMatrixModal } from '../../components/kdl/PriceMatrixModal';
import { DailyStockBatchModal } from '../../components/kdl/DailyStockBatchModal';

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
  const {
    items, loading, error, reload, options, detail, loadOptions, loadDetail,
    create, update, remove, addMedia, removeMedia, addGia, addTon, submitForReview,
  } = useKdlDtq();
  const toast = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [priceTarget, setPriceTarget] = useState(null);
  const [stockTarget, setStockTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitTarget, setSubmitTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadOptions().catch((err) => toast.error(toApiError(err).message));
  }, [loadOptions, toast]);

  const openForm = async (item) => {
    setEditing(null);
    if (item) {
      try {
        setEditing(await loadDetail(item.dtq_ma));
      } catch (err) {
        toast.error(toApiError(err).message);
        return;
      }
    }
    setFormOpen(true);
  };

  const openPrice = async (item) => {
    try {
      setPriceTarget(await loadDetail(item.dtq_ma));
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  };

  const openStock = async (item) => {
    try {
      setStockTarget(await loadDetail(item.dtq_ma));
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const message = await remove(deleteTarget.dtq_ma);
      toast.success(message || 'Đã xóa điểm tham quan');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmitReview = async () => {
    setSubmitting(true);
    try {
      const res = await submitForReview(submitTarget.dtq_ma);
      toast.success(res?.message || 'Đã gửi yêu cầu duyệt tới Sàn');
      setSubmitTarget(null);
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageSkeleton rows={5} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const formItem = editing && detail?.dtq_ma === editing.dtq_ma ? detail : editing;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Landmark className="w-6 h-6 text-brand-700" />
            <span>Quản lý Điểm tham quan, Giá &amp; Tồn vé</span>
          </h1>
          <p className="text-sm text-slate-500">
            Mỗi điểm tham quan gắn một khu dịch vụ; sửa nội dung sẽ chuyển về Chưa gửi duyệt, còn thêm giá/tồn vé
            vẫn giữ nguyên trạng thái duyệt.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openForm(null)}
          className="touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm điểm tham quan</span>
        </button>
      </div>

      <CrudTable
        items={items}
        columns={COLUMNS}
        idKey="dtq_ma"
        onEdit={openForm}
        onDelete={setDeleteTarget}
        rowActions={(item) => (
          <>
            <button type="button" onClick={() => openPrice(item)} className={BTN_ICON} aria-label="Bảng giá" title="Ma trận giá">
              <Tags className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => openStock(item)} className={BTN_ICON} aria-label="Tồn vé" title="Mở bán tồn vé">
              <CalendarDays className="w-4 h-4" />
            </button>
            {['CHUA_GUI_DUYET', 'DA_TU_CHOI'].includes(item.ttduyet_ma) && (
              <button type="button" onClick={() => setSubmitTarget(item)} className={BTN_ICON} aria-label="Gửi duyệt" title="Gửi Sàn duyệt">
                <Send className="w-4 h-4" />
              </button>
            )}
          </>
        )}
      />

      <ProductFormModal
        open={formOpen}
        kind="dtq"
        item={formItem}
        options={options}
        onClose={() => setFormOpen(false)}
        onAddMedia={addMedia}
        onRemoveMedia={removeMedia}
        onSubmit={async (payload) => {
          if (editing) {
            await update(editing.dtq_ma, payload);
            toast.success('Đã cập nhật điểm tham quan');
          } else {
            await create(payload);
            toast.success('Đã thêm điểm tham quan');
          }
        }}
      />

      <PriceMatrixModal
        open={Boolean(priceTarget)}
        detail={priceTarget}
        options={options}
        onClose={() => setPriceTarget(null)}
        onSubmit={async (payload) => {
          await addGia(priceTarget.dtq_ma, payload);
          toast.success('Đã thêm mức giá mới');
        }}
      />

      <DailyStockBatchModal
        open={Boolean(stockTarget)}
        detail={stockTarget}
        options={options}
        onClose={() => setStockTarget(null)}
        onSubmit={async (payload) => {
          const res = await addTon(stockTarget.dtq_ma, payload);
          toast.success(res?.message || 'Đã mở bán tồn vé');
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa điểm tham quan"
        message={`Bạn có chắc muốn xóa "${deleteTarget?.dtq_ten || ''}"? Thao tác này không thể hoàn tác.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        open={Boolean(submitTarget)}
        title="Gửi Sàn duyệt điểm tham quan"
        message={`Gửi "${submitTarget?.dtq_ten || ''}" tới Sàn kiểm duyệt? Hệ thống sẽ kiểm tra tài khoản SePay mặc định, chính sách phí hủy, biểu phí ngành, ảnh, khung giờ và bảng giá trước khi tiếp nhận.`}
        confirmLabel="Gửi duyệt"
        danger={false}
        loading={submitting}
        onCancel={() => setSubmitTarget(null)}
        onConfirm={handleSubmitReview}
      />
    </div>
  );
}
