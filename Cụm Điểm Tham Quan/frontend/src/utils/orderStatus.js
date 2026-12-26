export const ORDER_STATUS_LABEL = Object.freeze({
  CHO_THANH_TOAN: 'Chờ thanh toán',
  DA_THANH_TOAN: 'Đã thanh toán',
  HOAN_THANH: 'Hoàn thành',
  DA_HUY: 'Đã hủy',
});

export const ORDER_STATUS_STYLE = Object.freeze({
  CHO_THANH_TOAN: 'bg-amber-50 text-amber-700 border-amber-200',
  DA_THANH_TOAN: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  HOAN_THANH: 'bg-brand-50 text-brand-800 border-brand-200',
  DA_HUY: 'bg-rose-50 text-rose-700 border-rose-200',
});

export const ORDER_STATUS_TABS = Object.freeze([
  { value: '', label: 'Tất cả' },
  { value: 'CHO_THANH_TOAN', label: 'Chờ thanh toán' },
  { value: 'DA_THANH_TOAN', label: 'Đã thanh toán' },
  { value: 'HOAN_THANH', label: 'Hoàn thành' },
  { value: 'DA_HUY', label: 'Đã hủy' },
]);

export function orderStatusLabel(status) {
  return ORDER_STATUS_LABEL[status] || status || '—';
}
