import { Plus, Trash2, CheckCircle2, QrCode } from 'lucide-react';

export function BankAccountListCard({
  title,
  accounts = [],
  selectedKey = null,
  accountNoField,
  holderNameField,
  defaultFlagField,
  defaultBadgeLabel = 'Mặc định VietQR',
  accentColor = 'brand', // 'brand' | 'ocean'
  qrPreviewUrl = '',
  qrCaption = 'Xem trước mã VietQR',
  emptyText = 'Chưa có tài khoản nhận tiền.',
  onSelect,
  onCreateNew,
  onRequestDelete,
}) {
  const isOcean = accentColor === 'ocean';
  const btnCls = isOcean
    ? 'bg-ocean-50 text-ocean-700 hover:bg-ocean-100'
    : 'bg-brand-50 text-brand-700 hover:bg-brand-100';
  const activeCls = isOcean
    ? 'border-ocean-600 bg-ocean-50/50 ring-1 ring-ocean-600'
    : 'border-brand-600 bg-brand-50/50 ring-1 ring-brand-600';
  const numCls = isOcean ? 'text-ocean-800' : 'text-brand-800';

  return (
    <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">
          {title} ({accounts.length})
        </h3>
        <button
          type="button"
          onClick={onCreateNew}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold ${btnCls}`}
        >
          <Plus className="w-3.5 h-3.5" /> Thêm TK mới
        </button>
      </div>

      <div className="space-y-2">
        {accounts.map((acc) => {
          const stk = acc[accountNoField];
          const isSelected = selectedKey?.nhg_ma === acc.nhg_ma && selectedKey?.[accountNoField] === stk;
          return (
            <div
              key={`${acc.nhg_ma}_${stk}`}
              onClick={() => onSelect(acc)}
              className={`cursor-pointer rounded-xl border p-3 transition flex items-start justify-between gap-2 ${
                isSelected ? activeCls : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-slate-900 truncate">{acc.nhg_ten}</span>
                  {acc[defaultFlagField] && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3" /> {defaultBadgeLabel}
                    </span>
                  )}
                </div>
                <p className={`text-sm font-mono font-bold mt-0.5 ${numCls}`}>{stk}</p>
                <p className="text-[11px] text-slate-500">{acc[holderNameField]}</p>
              </div>
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  onRequestDelete(acc);
                }}
                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 shrink-0"
                title="Xóa tài khoản"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
        {accounts.length === 0 && <p className="text-xs text-slate-500 py-4 text-center">{emptyText}</p>}
      </div>

      {qrPreviewUrl && (
        <div className="pt-3 border-t border-slate-100 text-center space-y-2">
          <p className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1">
            <QrCode className={`w-3.5 h-3.5 ${numCls}`} /> {qrCaption}
          </p>
          <img
            src={qrPreviewUrl}
            alt="VietQR Preview"
            loading="lazy"
            className="w-44 mx-auto rounded-xl border border-slate-200 bg-white p-1.5"
          />
        </div>
      )}
    </div>
  );
}
