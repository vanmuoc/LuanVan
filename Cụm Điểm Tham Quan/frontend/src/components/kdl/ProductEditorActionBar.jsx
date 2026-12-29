import { Link } from 'react-router-dom';
import { Save, Send, Tags } from 'lucide-react';
import { ConfirmDialog } from '../common/ConfirmDialog';

/** Thanh hành động cố định dưới đáy + hộp thoại xác nhận cho trang soạn thảo Dịch vụ / Điểm tham quan. */
export function ProductEditorActionBar({
  listRoute, label, hasId, changedPricesCount, isApproved, infoDirty, contentDirty, shiftDirty, maxDirty,
  canSubmit, busy, savingMode, confirmOpen, onSavePrices, onRequestSaveInfo, onSubmitReview,
  onCancelConfirm, onConfirmSaveInfo,
}) {
  const opsOnly = Boolean(hasId) && !contentDirty && (shiftDirty || maxDirty);
  const saveLabel = savingMode === 'draft' ? 'Đang lưu...'
    : opsOnly && shiftDirty && maxDirty ? 'Lưu giờ & vé tối đa'
      : opsOnly && maxDirty ? 'Lưu số vé tối đa'
        : opsOnly && shiftDirty ? 'Lưu khung giờ'
          : isApproved ? 'Cập nhật thông tin' : 'Lưu thay đổi';
  return (
    <>
      <div className="sticky bottom-3 z-20 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-5 py-3 flex flex-wrap items-center justify-end gap-2.5 shadow-lg">
        <Link to={listRoute} className="touch-target px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center">
          Hủy
        </Link>
        {hasId && changedPricesCount > 0 && (
          <button type="button" disabled={busy} onClick={onSavePrices} className="touch-target inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-sm font-bold disabled:opacity-60">
            <Tags className="w-4 h-4" /><span>{savingMode === 'price' ? 'Đang lưu giá...' : 'Lưu giá ngay'}</span>
          </button>
        )}
        {(!isApproved || infoDirty) && (
          <button type="button" disabled={busy} onClick={onRequestSaveInfo} className="touch-target inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-brand-600 bg-white text-brand-700 hover:bg-brand-50 text-sm font-bold disabled:opacity-60">
            <Save className="w-4 h-4" /><span>{saveLabel}</span>
          </button>
        )}
        {canSubmit && (
          <button type="button" disabled={busy} onClick={onSubmitReview} className="touch-target inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60">
            <Send className="w-4 h-4" /><span>{savingMode === 'submit' ? 'Đang gửi duyệt...' : 'Lưu & Gửi duyệt'}</span>
          </button>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Cập nhật thông tin sản phẩm"
        message={`Sản phẩm đang Đã duyệt. Khi cập nhật nội dung/ảnh/video, ${label} sẽ quay về trạng thái Chưa gửi duyệt và tạm ẩn khỏi khách cho đến khi Sàn duyệt lại. (Khung giờ, Bảng giá và Số vé tối đa/ngày được lưu riêng mà không làm gián đoạn hiển thị). Bạn có chắc muốn tiếp tục?`}
        confirmLabel="Cập nhật & cần duyệt lại"
        danger={false}
        onCancel={onCancelConfirm}
        onConfirm={onConfirmSaveInfo}
      />
    </>
  );
}
