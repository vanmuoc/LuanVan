import { Landmark } from 'lucide-react';

export function BankAccountFieldsCard({
  heading,
  banks = [],
  bankCode,
  accountNo,
  holderName,
  isDefault,
  accountNoLabel = 'Số tài khoản',
  holderNameLabel = 'Tên chủ tài khoản (IN HOA không dấu)',
  defaultCheckboxLabel,
  accentColor = 'brand',
  onChangeBank,
  onChangeAccountNo,
  onChangeHolderName,
  onChangeDefault,
}) {
  const isOcean = accentColor === 'ocean';
  const iconTone = isOcean ? 'text-ocean-700' : 'text-brand-700';
  const focusRing = isOcean ? 'focus:ring-ocean-500' : 'focus:ring-brand-500';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Landmark className={`w-5 h-5 ${iconTone}`} />
        <h3 className="text-base font-bold text-slate-900">{heading}</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-sm font-semibold text-slate-700 mb-1">Ngân hàng thụ hưởng</label>
          <select
            required
            value={bankCode}
            onChange={(e) => onChangeBank(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 ${focusRing} focus:outline-none`}
          >
            <option value="">-- Chọn ngân hàng hỗ trợ VietQR / SePay --</option>
            {banks.map((b) => (
              <option key={b.nhg_ma} value={b.nhg_ma}>
                {b.nhg_ten} (BIN: {b.nhg_bin || '—'})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">{accountNoLabel}</label>
          <input
            type="text"
            required
            value={accountNo}
            onChange={(e) => onChangeAccountNo(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono focus:ring-2 ${focusRing} focus:outline-none`}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">{holderNameLabel}</label>
          <input
            type="text"
            required
            value={holderName}
            onChange={(e) => onChangeHolderName(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase focus:ring-2 ${focusRing} focus:outline-none`}
          />
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer pt-1">
        <input
          type="checkbox"
          checked={isDefault}
          onChange={(e) => onChangeDefault(e.target.checked)}
          className={`w-4 h-4 rounded ${iconTone}`}
        />
        <span>{defaultCheckboxLabel}</span>
      </label>
    </div>
  );
}
