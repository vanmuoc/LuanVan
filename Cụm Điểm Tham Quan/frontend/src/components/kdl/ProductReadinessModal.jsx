import { useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { ProductReadinessChecklist } from './ProductReadinessChecklist';
import { mergeConditions, summarizeConditions } from '../../utils/kdlReadiness';

/**
 * Hộp thoại cảnh báo điều kiện tạo / gửi duyệt.
 * `onProceed` chỉ truyền khi được phép tạo nháp dù còn thiếu điều kiện gửi duyệt.
 */
export function ProductReadinessModal({
  open, title = 'Điều kiện tạo sản phẩm', data, extraItems = [], loading = false, error = '',
  onClose, onProceed, proceedLabel = 'Vẫn tạo nháp', secondary = null, onRetry = null,
}) {
  const items = useMemo(() => mergeConditions(data?.danh_sach, extraItems), [data, extraItems]);
  const sum = useMemo(() => summarizeConditions(items), [items]);
  const canProceed = Boolean(onProceed) && sum.coTheTaoNhap;
  // Chưa có dữ liệu backend và chưa có điều kiện sống: chỉ hiện "đang kiểm tra", không kết luận vội.
  const hasAny = Boolean(data) || extraItems.length > 0;

  return (
    <CenterModal open={open} title={title} onClose={onClose} maxWidth="max-w-2xl">
      <div className="space-y-4">
        {hasAny && !(loading && !data) && (
          <p className={`rounded-xl px-4 py-2.5 text-sm leading-relaxed ${sum.thieu ? 'bg-amber-50 text-amber-900 border border-amber-200' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'}`}>
            Đã đạt <strong>{sum.dat}/{sum.tong}</strong> điều kiện.
            {sum.thieu
              ? ' Bạn vẫn có thể lưu nháp và bổ sung ảnh, khung giờ, bảng giá; nhưng phải xử lý các mục bên dưới trước khi gửi Sàn duyệt.'
              : ' Sản phẩm đã đủ điều kiện gửi Sàn duyệt.'}
          </p>
        )}

        {loading && !error && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Đang kiểm tra điều kiện...
          </div>
        )}

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 space-y-2">
            <p>{error}</p>
            {onRetry && (
              <button type="button" onClick={onRetry} className="px-3 py-1.5 rounded-lg border border-rose-300 text-xs font-bold text-rose-700 hover:bg-rose-100">
                Thử lại
              </button>
            )}
          </div>
        ) : (
          <ProductReadinessChecklist items={items} />
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button type="button" onClick={onClose} className="touch-target px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50">
            Đóng
          </button>
          {secondary && (
            <button type="button" onClick={secondary.onClick} className="touch-target px-4 py-2 rounded-xl border border-brand-600 bg-white text-brand-700 text-sm font-bold hover:bg-brand-50">
              {secondary.label}
            </button>
          )}
          {onProceed && (
            <button
              type="button"
              onClick={onProceed}
              disabled={!canProceed}
              title={canProceed ? '' : 'Còn thiếu điều kiện bắt buộc để tạo sản phẩm'}
              className="touch-target px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {proceedLabel}
            </button>
          )}
        </div>
      </div>
    </CenterModal>
  );
}
