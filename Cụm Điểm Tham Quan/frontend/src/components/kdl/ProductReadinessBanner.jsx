import { AlertTriangle, CheckCircle2, ListChecks } from 'lucide-react';
import { summarizeConditions } from '../../utils/kdlReadiness';

/** Banner gọn trong trang soạn thảo: tóm tắt điều kiện còn thiếu và mở lại hộp thoại chi tiết. */
export function ProductReadinessBanner({ items = [], loading = false, onOpen }) {
  if (loading || !items.length) return null;
  const sum = summarizeConditions(items);
  if (!sum.thieu) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs sm:text-sm text-emerald-800 flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Đã đủ <strong>{sum.tong}</strong> điều kiện để gửi Sàn duyệt.</span>
      </div>
    );
  }
  const missing = items.filter((x) => !x.dat);
  const chanTao = missing.filter((x) => x.muc_do === 'chan_tao');
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-900 flex flex-wrap items-center gap-2">
      <AlertTriangle className="w-4 h-4 shrink-0" />
      <span className="flex-1 min-w-0">
        Còn <strong>{sum.thieu}/{sum.tong}</strong> điều kiện chưa đạt
        {chanTao.length > 0 ? ` (trong đó ${chanTao.length} mục bắt buộc để lưu nháp)` : ''}:{' '}
        {missing.slice(0, 3).map((x) => x.tieu_de).join(' · ')}
        {missing.length > 3 ? ` · +${missing.length - 3} mục` : ''}
      </span>
      {onOpen && (
        <button type="button" onClick={onOpen} className="touch-target inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-bold text-amber-900 hover:bg-amber-100">
          <ListChecks className="w-3.5 h-3.5" /> Xem chi tiết
        </button>
      )}
    </div>
  );
}
