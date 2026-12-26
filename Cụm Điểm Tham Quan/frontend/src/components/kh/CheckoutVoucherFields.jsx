import { formatCurrencyVND } from '../../utils/formatters';
import { selectedToken, voucherKey } from '../../utils/voucherOption';

export function VoucherSelect({ options, selectedKey, onChange, disabled }) {
  const value = selectedToken(options, selectedKey);
  const handleChange = (event) => {
    const option = options.find((item) => item.token === event.target.value);
    onChange(option ? voucherKey(option) : '');
  };
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={handleChange}
      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-60"
    >
      <option value="">Không dùng mã</option>
      {options.map((option) => (
        <option key={option.token} value={option.token}>
          {option.ten}
          {option.phantram ? ` · giảm ${Number(option.phantram)}%` : ''}
          {option.giam_toi_da ? ` (tối đa ${formatCurrencyVND(option.giam_toi_da)})` : ''}
          {!option.giam_toi_da && option.gia_tri_toi_thieu
            ? ` · đơn từ ${formatCurrencyVND(option.gia_tri_toi_thieu)}`
            : ''}
        </option>
      ))}
    </select>
  );
}

export function SummaryRow({ label, value, strong = false, muted = false }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${strong ? 'text-base font-extrabold text-slate-900' : 'text-sm'}`}>
      <span className={muted ? 'text-slate-400' : 'text-slate-600'}>{label}</span>
      <span className={`tabular-nums ${strong ? 'text-brand-800' : 'font-semibold text-slate-800'}`}>
        {formatCurrencyVND(value)}
      </span>
    </div>
  );
}
