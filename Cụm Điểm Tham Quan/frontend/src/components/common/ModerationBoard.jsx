import { useMemo, useState } from 'react';
import { Ban, Check, ShieldCheck, X } from 'lucide-react';
import { PageSkeleton } from './PageSkeleton';
import { EmptyState, ErrorState } from './EmptyState';
import { CenterModal } from './CenterModal';

const STATUS = {
  CHUA_GUI_DUYET: ['Chưa gửi duyệt', 'bg-slate-100 text-slate-600'],
  CHUA_DUYET: ['Chờ Sàn duyệt', 'bg-amber-100 text-amber-800'],
  DA_DUYET: ['Đã duyệt', 'bg-emerald-100 text-emerald-700'],
  DA_TU_CHOI: ['Bị từ chối', 'bg-rose-100 text-rose-700'],
  DINH_CHI: ['Đình chỉ', 'bg-slate-800 text-white'],
};
const TABS = [
  ['ALL', 'Tất cả'], ['CHUA_DUYET', 'Chờ Sàn duyệt'], ['DA_DUYET', 'Đã duyệt'],
  ['DA_TU_CHOI', 'Bị từ chối'], ['DINH_CHI', 'Đình chỉ'], ['CHUA_GUI_DUYET', 'Chưa gửi duyệt'],
];
const ACT = {
  DUYET: { code: 'DA_DUYET', label: 'Duyệt', needReason: false, cls: 'bg-emerald-600 hover:bg-emerald-700', icon: Check },
  TU_CHOI: { code: 'DA_TU_CHOI', label: 'Từ chối', needReason: true, cls: 'bg-rose-600 hover:bg-rose-700', icon: X },
  DINH_CHI: { code: 'DINH_CHI', label: 'Đình chỉ', needReason: true, cls: 'bg-slate-800 hover:bg-slate-900', icon: Ban },
};
const ROW_ACTIONS = {
  CHUA_DUYET: [ACT.DUYET, ACT.TU_CHOI],
  DA_DUYET: [ACT.DINH_CHI],
  DINH_CHI: [{ ...ACT.DUYET, label: 'Mở duyệt lại' }],
};
const BTN = 'touch-target inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition text-white mx-0.5';
const INPUT = 'mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-ocean-500 focus:outline-none';

export function ModerationBoard({ title, subtitle, icon: Icon, items, loading, error, reload, onDecide, columns, idKey, nameKey }) {
  const [filterTab, setFilterTab] = useState('ALL');
  const [target, setTarget] = useState(null);
  const [action, setAction] = useState(null);
  const [noidung, setNoidung] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const counts = useMemo(() => {
    const map = { ALL: items.length };
    for (const it of items) { const st = it.ttduyet_ma || 'CHUA_GUI_DUYET'; map[st] = (map[st] || 0) + 1; }
    return map;
  }, [items]);

  const filtered = useMemo(
    () => (filterTab === 'ALL' ? items : items.filter((it) => (it.ttduyet_ma || 'CHUA_GUI_DUYET') === filterTab)),
    [items, filterTab]
  );

  const close = () => { if (!busy) { setTarget(null); setAction(null); setErrMsg(''); } };
  const submit = async () => {
    if (action.needReason && noidung.trim().length < 5) return setErrMsg('Vui lòng nhập lý do ít nhất 5 ký tự.');
    setBusy(true); setErrMsg('');
    try {
      await onDecide(target[idKey], { ttduyet_ma: action.code, noidung: noidung.trim() });
      setTarget(null); setAction(null);
    } catch (err) { setErrMsg(err?.message || 'Không thể gửi quyết định kiểm duyệt'); }
    finally { setBusy(false); }
  };

  if (loading) return <PageSkeleton rows={5} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          {Icon && <Icon className="w-6 h-6 text-ocean-700" />}<span>{title}</span>
        </h1>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
        {TABS.map(([code, label]) => (
          <button key={code} type="button" onClick={() => setFilterTab(code)} className={`touch-target inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition ${filterTab === code ? 'bg-ocean-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>
            <span>{label}</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[11px] ${filterTab === code ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>{counts[code] || 0}</span>
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="Không có hồ sơ trong nhóm này" description="Chọn tab trạng thái khác hoặc chờ chủ KDL gửi duyệt hồ sơ mới." />
      ) : (
        <div className="overflow-x-auto bg-white border border-slate-200 rounded-2xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {columns.map((col) => <th key={col.key} className="px-4 py-3 text-left font-semibold whitespace-nowrap">{col.label}</th>)}
                <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">Quyết định</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const st = item.ttduyet_ma || 'CHUA_GUI_DUYET';
                const [text, cls] = STATUS[st] || STATUS.CHUA_GUI_DUYET;
                const acts = ROW_ACTIONS[st] || [];
                return (
                  <tr key={item[idKey]} className="border-t border-slate-100 hover:bg-slate-50/60">
                    {columns.map((col) => <td key={col.key} className="px-4 py-3 align-top text-slate-700">{col.render ? col.render(item) : (item[col.key] ?? '—')}</td>)}
                    <td className="px-4 py-3 align-top">
                      <span className={`inline-block px-2 py-1 rounded-lg text-xs font-semibold ${cls}`}>{text}</span>
                      {item.noidung && <p className="mt-1 text-xs text-slate-500 max-w-[220px]">{item.noidung}</p>}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      {acts.length === 0 ? <span className="text-xs text-slate-400 italic">Chờ KDL gửi duyệt</span> : acts.map((act) => (
                        <button key={act.code} type="button" onClick={() => { setTarget(item); setAction(act); setNoidung(''); setErrMsg(''); }} className={`${BTN} ${act.cls}`} title={act.label}>
                          <act.icon className="w-3.5 h-3.5" /><span>{act.label}</span>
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
          ) : <p className="text-sm text-slate-600">Xác nhận duyệt hồ sơ này để hiển thị mở bán công khai trên Sàn. Chủ KDL sẽ nhận thông báo kết quả.</p>}
          {errMsg && <p className="text-sm font-medium text-rose-600">{errMsg}</p>}
          <div className="flex items-center justify-end gap-2.5">
            <button type="button" onClick={close} disabled={busy} className="touch-target px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50">Hủy</button>
            <button type="button" onClick={submit} disabled={busy} className={`touch-target px-4 py-2 rounded-xl text-sm font-semibold text-white ${action?.cls || 'bg-ocean-700'}`}>{busy ? 'Đang gửi...' : action?.label}</button>
          </div>
        </div>
      </CenterModal>
    </div>
  );
}
