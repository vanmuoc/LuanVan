import { useState } from 'react';
import { Ban, Check, ShieldCheck, X } from 'lucide-react';
import { PageSkeleton } from './PageSkeleton';
import { EmptyState, ErrorState } from './EmptyState';
import { CenterModal } from './CenterModal';

const STATUS = {
  CHUA_GUI_DUYET: ['Chưa gửi duyệt', 'bg-slate-100 text-slate-600'],
  CHUA_DUYET: ['Chờ Sàn duyệt', 'bg-amber-100 text-amber-700'],
  DA_DUYET: ['Đã duyệt', 'bg-emerald-100 text-emerald-700'],
  DA_TU_CHOI: ['Bị từ chối', 'bg-rose-100 text-rose-700'],
  DINH_CHI: ['Đình chỉ', 'bg-rose-100 text-rose-700'],
};
const ACTIONS = [
  { code: 'DA_DUYET', label: 'Duyệt', needReason: false, cls: 'bg-emerald-600 hover:bg-emerald-700', icon: Check },
  { code: 'DA_TU_CHOI', label: 'Từ chối', needReason: true, cls: 'bg-rose-600 hover:bg-rose-700', icon: X },
  { code: 'DINH_CHI', label: 'Đình chỉ', needReason: true, cls: 'bg-slate-800 hover:bg-slate-900', icon: Ban },
];
const BTN = 'touch-target p-2 rounded-lg transition disabled:opacity-50 text-white mx-0.5';
const INPUT = 'mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';

/** Bảng kiểm duyệt dùng chung cho Sàn: hiển thị trạng thái + hộp quyết định kèm lý do. */
export function ModerationBoard({ title, subtitle, icon: Icon, items, loading, error, reload, onDecide, columns, idKey, nameKey }) {
  const [target, setTarget] = useState(null);
  const [action, setAction] = useState(null);
  const [noidung, setNoidung] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const open = (item, act) => {
    setTarget(item); setAction(act); setNoidung(''); setErrMsg('');
  };
  const close = () => {
    if (busy) return;
    setTarget(null); setAction(null); setErrMsg('');
  };
  const submit = async () => {
    if (action.needReason && noidung.trim().length < 5) return setErrMsg('Vui lòng nhập lý do ít nhất 5 ký tự.');
    setBusy(true); setErrMsg('');
    try {
      await onDecide(target[idKey], { ttduyet_ma: action.code, noidung: noidung.trim() });
      setTarget(null); setAction(null);
    } catch (err) {
      setErrMsg(err?.message || 'Không thể gửi quyết định kiểm duyệt');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <PageSkeleton rows={5} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          {Icon && <Icon className="w-6 h-6 text-brand-700" />}
          <span>{title}</span>
        </h1>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>

      {items.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Chưa có hồ sơ nào" description="Khi chủ KDL gửi duyệt, hồ sơ sẽ xuất hiện tại đây để Sàn xử lý." />
      ) : (
        <div className="overflow-x-auto bg-white border border-slate-200 rounded-2xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className="px-4 py-3 text-left font-semibold whitespace-nowrap">{col.label}</th>
                ))}
                <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">Quyết định</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const [text, cls] = STATUS[item.ttduyet_ma] || STATUS.CHUA_GUI_DUYET;
                return (
                  <tr key={item[idKey]} className="border-t border-slate-100 hover:bg-slate-50/60">
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3 align-top text-slate-700">
                        {col.render ? col.render(item) : (item[col.key] ?? '—')}
                      </td>
                    ))}
                    <td className="px-4 py-3 align-top">
                      <span className={`inline-block px-2 py-1 rounded-lg text-xs font-semibold ${cls}`}>{text}</span>
                      {item.noidung && <p className="mt-1 text-xs text-slate-500 max-w-[220px]">{item.noidung}</p>}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      {ACTIONS.map((act) => (
                        <button key={act.code} type="button" onClick={() => open(item, act)} className={`${BTN} ${act.cls}`} aria-label={act.label} title={act.label}>
                          <act.icon className="w-4 h-4" />
                        </button>
                      ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <CenterModal open={Boolean(target && action)} title={`${action?.label || ''}: ${target?.[nameKey] || ''}`} onClose={close} maxWidth="max-w-lg">
        <div className="space-y-4">
          {action?.needReason ? (
            <label className="block text-sm">
              <span className="font-semibold text-slate-700">Lý do gửi tới KDL (bắt buộc, ≥ 5 ký tự)</span>
              <textarea value={noidung} onChange={(e) => setNoidung(e.target.value)} rows={4} className={INPUT} placeholder="Nêu rõ lý do để chủ KDL chỉnh sửa và gửi lại..." />
            </label>
          ) : (
            <p className="text-sm text-slate-600">Xác nhận duyệt hồ sơ này. Chủ KDL sẽ nhận được thông báo kết quả.</p>
          )}
          {errMsg && <p className="text-sm font-medium text-rose-600">{errMsg}</p>}
          <div className="flex items-center justify-end gap-2.5">
            <button type="button" onClick={close} disabled={busy} className="touch-target px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50">Hủy</button>
            <button type="button" onClick={submit} disabled={busy} className={`touch-target px-4 py-2 rounded-xl text-sm font-semibold text-white ${action?.cls || 'bg-brand-700'}`}>
              {busy ? 'Đang gửi...' : action?.label}
            </button>
          </div>
        </div>
      </CenterModal>
    </div>
  );
}
