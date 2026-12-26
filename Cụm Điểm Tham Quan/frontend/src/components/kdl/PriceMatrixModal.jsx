import { useEffect, useMemo, useState } from 'react';
import { CenterModal } from '../common/CenterModal';
import { toApiError } from '../../config/http';
import { formatCurrencyVND } from '../../utils/formatters';
import { calcCommissionBreakdown, formatShiftRange } from '../../utils/priceScheduleUtils';

const INPUT =
  'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-brand-500 focus:outline-none';
const giaOf = (row) => row.gdvkdl_gia ?? row.gtq_gia ?? '';

/** Ma trận giá [Đối tượng vé × Khung giờ] hiển thị trực tiếp Thực nhận của KDL sau phí chiết khấu Sàn. */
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
  const feePct = useMemo(() => {
    const n = (options?.nganh || []).find((x) => x.ndv_ma === detail?.ndv_ma);
    return n?.pcks_phantram_hien_hanh ?? 0;
  }, [options, detail?.ndv_ma]);

  const baseline = useMemo(() => {
    const map = {};
    (detail?.bang_gia || []).forEach((row) => {
      const raw = giaOf(row);
      map[`${row.dtv_ma}|${row.kgpvkdl_ma}`] = raw === '' ? '' : String(Math.round(Number(raw)));
    });
    return map;
  }, [detail]);

  useEffect(() => {
    if (open) {
      setValues({ ...baseline });
      setError('');
    }
  }, [open, baseline]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const changes = Object.entries(values).filter(([k, v]) => {
      const clean = String(v ?? '').trim();
      return clean !== '' && clean !== (baseline[k] ?? '');
    });
    if (!changes.length) {
      setError('Chưa có mức giá nào thay đổi so với giá hiện hành');
      return;
    }
    setSaving(true);
    setError('');
    try {
      for (const [k, v] of changes) {
        const [dtv_ma, kgpvkdl_ma] = k.split('|');
        await onSubmit({ dtv_ma, kgpvkdl_ma, gia: String(v).trim() });
      }
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterModal open={open} title="Thiết lập Ma trận Giá theo Đối tượng vé × Khung giờ" onClose={onClose} maxWidth="max-w-4xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs sm:text-sm text-slate-500">
            Nhập <strong>Giá KDL thực nhận (VNĐ)</strong>. Hệ thống tự cộng phí sàn để ra <strong>giá khách thấy</strong> và giữ nguyên trạng thái duyệt.
          </p>
          <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
            Phí sàn: {Number(feePct).toFixed(2).replace(/\.00$/, '')}%
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="px-3.5 py-2.5 text-left font-bold">Đối tượng vé</th>
                {cols.map((kg) => (
                  <th key={kg.kgpvkdl_ma} className="px-3.5 py-2.5 text-left whitespace-nowrap">
                    <p className="font-bold text-slate-800">{kg.kgpvkdl_ten}</p>
                    <p className="text-[11px] font-normal text-slate-500">{formatShiftRange(kg.kgpvkdl_batdau, kg.kgpvkdl_ketthuc)}</p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((dtv) => (
                <tr key={dtv.dtv_ma} className="border-t border-slate-100">
                  <td className="px-3.5 py-3 font-semibold text-slate-800 align-top whitespace-nowrap">{dtv.dtv_ten}</td>
                  {cols.map((kg) => {
                    const k = `${dtv.dtv_ma}|${kg.kgpvkdl_ma}`;
                    const val = values[k] ?? '';
                    const bd = calcCommissionBreakdown(val, feePct);
                    const changed = String(val).trim() !== '' && String(val).trim() !== (baseline[k] ?? '');
                    return (
                      <td key={k} className="px-3.5 py-2.5 min-w-[165px] align-top">
                        <input
                          type="number"
                          min="0"
                          step="1000"
                          value={val}
                          onChange={(e) => setValues((prev) => ({ ...prev, [k]: e.target.value }))}
                          placeholder="Chưa đặt giá"
                          className={`${INPUT} ${changed ? 'border-ocean-500 bg-ocean-50/40' : ''}`}
                        />
                        {bd.hasPrice ? (
                          <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                            Khách thấy: <strong className="text-brand-700">{bd.khachTra}</strong>
                            <span className="block text-slate-400">+{bd.phiSan} phí sàn ({bd.feePctText}%)</span>
                          </p>
                        ) : baseline[k] ? (
                          <p className="text-[11px] text-slate-400 mt-1">Hiện tại (KDL nhận): {formatCurrencyVND(baseline[k])}</p>
                        ) : null}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {rows.length === 0 && <p className="text-sm text-slate-400">Chưa có đối tượng vé trên Sàn.</p>}
        {cols.length === 0 && <p className="text-sm text-slate-400">Sản phẩm chưa gán khung giờ phục vụ.</p>}
        {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2.5">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold">Hủy</button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60">
            {saving ? 'Đang lưu...' : 'Lưu các mức giá mới'}
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
