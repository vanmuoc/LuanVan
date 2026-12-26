import { X } from 'lucide-react';
import { formatCurrencyVND, formatDateVN } from '../../utils/formatters';

/** Dải chip hiển thị bộ lọc đang bật (không bao giờ lộ khóa thô *_ma), có nút × gỡ từng tiêu chí. */
export function ActiveFilterChips({ kind, filters, options, wardOptions = [], onChange, onReset }) {
  const chips = [];
  const loaiList = (kind === 'dich-vu' ? options?.loai_dich_vu : options?.loai_diem_tham_quan) || [];

  if (filters.q) chips.push({ key: 'q', label: `Từ khóa: "${filters.q}"`, clear: { q: '' } });
  if (filters.th_ma) {
    const name = (options?.tinh || []).find((t) => t.th_ma === filters.th_ma)?.th_ten;
    chips.push({ key: 'th_ma', label: `Tỉnh/Thành: ${name || 'Đang tải bộ lọc…'}`, clear: { th_ma: '', xa_ma: '' } });
  }
  if (filters.xa_ma) {
    const name = wardOptions.find((x) => x.xa_ma === filters.xa_ma)?.xa_ten;
    chips.push({ key: 'xa_ma', label: `Xã/Phường: ${name || 'Đang tải bộ lọc…'}`, clear: { xa_ma: '' } });
  }
  if (filters.ndv_ma) {
    const name = (options?.nganh || []).find((n) => n.ndv_ma === filters.ndv_ma)?.ndv_ten;
    chips.push({ key: 'ndv_ma', label: `Ngành: ${name || 'Đang tải bộ lọc…'}`, clear: { ndv_ma: '' } });
  }
  if (filters.loai_ma) {
    const found = loaiList.find((l) => (l.ldvkql_ma || l.ldtq_ma) === filters.loai_ma);
    const name = found?.ldvkql_ten || found?.ldtq_ten;
    chips.push({ key: 'loai_ma', label: `Loại: ${name || 'Đang tải bộ lọc…'}`, clear: { loai_ma: '' } });
  }
  if (filters.ngay) chips.push({ key: 'ngay', label: `Ngày: ${formatDateVN(filters.ngay)}`, clear: { ngay: '' } });
  if (filters.gia_tu || filters.gia_den) {
    const text = filters.gia_tu && filters.gia_den
      ? `${formatCurrencyVND(filters.gia_tu)} – ${formatCurrencyVND(filters.gia_den)}`
      : filters.gia_tu
        ? `Từ ${formatCurrencyVND(filters.gia_tu)}`
        : `Đến ${formatCurrencyVND(filters.gia_den)}`;
    chips.push({ key: 'gia', label: `Giá: ${text}`, clear: { gia_tu: '', gia_den: '' } });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Bộ lọc đang áp dụng">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => onChange(chip.clear)}
          className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800 hover:bg-brand-100 transition"
        >
          <span>{chip.label}</span>
          <X className="w-3.5 h-3.5" />
        </button>
      ))}
      <button type="button" onClick={onReset} className="text-xs font-semibold text-slate-500 underline decoration-dotted hover:text-brand-700 px-1">
        Xóa tất cả
      </button>
    </div>
  );
}
