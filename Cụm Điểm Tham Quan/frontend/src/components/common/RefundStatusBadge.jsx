export const REFUND_STATUS_META = Object.freeze({
  CHO_CHUYEN_TIEN: { label: 'Chờ chuyển tiền', style: 'border-amber-200 bg-amber-50 text-amber-800' },
  CHO_KHACH_XAC_NHAN: { label: 'Chờ khách xác nhận', style: 'border-ocean-200 bg-ocean-50 text-ocean-800' },
  KHIEU_NAI_CHUA_NHAN: { label: 'Khiếu nại chưa nhận', style: 'border-rose-200 bg-rose-50 text-rose-800' },
  DA_HOAN_TIEN: { label: 'Đã hoàn tiền', style: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
});

export const REFUND_STATUS_TABS = Object.freeze([
  { value: '', label: 'Tất cả' },
  { value: 'CHO_CHUYEN_TIEN', label: 'Chờ chuyển tiền' },
  { value: 'CHO_KHACH_XAC_NHAN', label: 'Chờ khách xác nhận' },
  { value: 'KHIEU_NAI_CHUA_NHAN', label: 'Khiếu nại' },
  { value: 'DA_HOAN_TIEN', label: 'Đã hoàn tiền' },
]);

/** Nhãn trạng thái phiếu hoàn tiền (`hoantien_kdl`). */
export function RefundStatusBadge({ status }) {
  const meta = REFUND_STATUS_META[status] || { label: status || 'Không rõ', style: 'border-slate-200 bg-slate-50 text-slate-600' };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.style}`}>
      {meta.label}
    </span>
  );
}
