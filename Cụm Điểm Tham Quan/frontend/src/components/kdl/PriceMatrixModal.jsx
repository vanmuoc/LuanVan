import { useEffect, useMemo, useState } from 'react';
import { CenterModal } from '../common/CenterModal';
import { toApiError } from '../../config/http';
import { formatCurrencyVND } from '../../utils/formatters';

const INPUT =
  'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';

const giaOf = (row) => row.gdvkdl_gia ?? row.gtq_gia ?? '';

/** Ma trận giá [Đối tượng vé × Khung giờ]; mỗi ô ghi thêm 1 mốc giá mới (không reset duyệt). */
export function PriceMatrixModal({ open, detail, options, onClose, onSubmit }) {
  const [values, setValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const rows = options?.dtv || [];
  const kgIds = detail?.kgpvkdl_ma || [];
  const cols = useMemo(
    () => (options?.khung_gio || []).filter((x) => kgIds.includes(x.kgpvkdl_ma)),
    [options, kgIds.join('|')]
  );

  const baseline = useMemo(() => {
    const map = {};
    (detail?.bang_gia || []).forEach((row) => {
      map[`${row.dtv_ma}|${row.kgpvkdl_ma}`] = String(giaOf(row));
    });
    return map;
  }, [detail]);

  useEffect(() => {
    if (open) {
      setValues({});
      setError('');
    }
  }, [open, detail]);

  const key = (dtvMa, kgMa) => `${dtvMa}|${kgMa}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const changes = Object.entries(values).filter(([k, v]) => String(v).trim() !== '' && v !== baseline[k]);
    if (!changes.length) {
      setError('Chưa có mức giá nào thay đổi');
      return;
    }
    setSaving(true);
    setError('');
    try {
      for (const [k, v] of changes) {
        const [dtv_ma, kgpvkdl_ma] = k.split('|');
        await onSubmit({ dtv_ma, kgpvkdl_ma, gia: String(v) });
      }
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterModal open={open} title="Ma trận giá theo Đối tượng vé × Khung giờ" onClose={onClose} maxWidth="max-w-3xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-500">
          Nhập mức giá mới cho ô cần đổi. Mỗi lần lưu sẽ ghi thêm một mốc giá mới, giữ nguyên trạng thái duyệt.
        </p>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 text-left font-semibold">Đối tượng vé</th>
                {cols.map((kg) => (
                  <th key={kg.kgpvkdl_ma} className="px-3 py-2 text-left font-semibold whitespace-nowrap">
                    {kg.kgpvkdl_ten}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((dtv) => (
                <tr key={dtv.dtv_ma} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-700">{dtv.dtv_ten}</td>
                  {cols.map((kg) => {
                    const k = key(dtv.dtv_ma, kg.kgpvkdl_ma);
                    const current = baseline[k];
                    return (
                      <td key={k} className="px-3 py-2 min-w-[130px]">
                        <input
                          type="number"
                          min="0"
                          step="1000"
                          value={values[k] ?? ''}
                          onChange={(e) => setValues((prev) => ({ ...prev, [k]: e.target.value }))}
                          placeholder={current ? formatCurrencyVND(current) : 'Chưa có giá'}
                          className={INPUT}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="text-sm text-slate-400">Chưa có đối tượng vé.</p>}
        {cols.length === 0 && <p className="text-sm text-slate-400">Sản phẩm chưa gán khung giờ phục vụ.</p>}
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2.5">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold">Hủy</button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-brand-700 text-white text-sm font-semibold disabled:opacity-60">
            {saving ? 'Đang lưu...' : 'Lưu mức giá'}
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
