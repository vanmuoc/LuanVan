import { useEffect, useMemo, useState } from 'react';
import { CenterModal } from '../common/CenterModal';
import { toApiError } from '../../config/http';

const INPUT =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';

function todayVn() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
}

function plusDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return next.toISOString().slice(0, 10);
}

/** Mở bán / cập nhật tồn vé theo dải ngày (tối đa 90 ngày/lần) cho cả Dịch vụ & Điểm tham quan. */
export function DailyStockBatchModal({ open, detail, options, onClose, onSubmit }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const kgOptions = useMemo(
    () => (options?.khung_gio || []).filter((x) => (detail?.kgpvkdl_ma || []).includes(x.kgpvkdl_ma)),
    [options, detail]
  );

  useEffect(() => {
    if (open) {
      const tu = todayVn();
      setForm({
        dtv_ma: '',
        kgpvkdl_ma: kgOptions[0]?.kgpvkdl_ma || '',
        tu_ngay: tu,
        den_ngay: plusDays(tu, 6),
        soluongton: '',
        sovetoida: '',
      });
      setError('');
    }
  }, [open, detail]);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        dtv_ma: form.dtv_ma,
        kgpvkdl_ma: form.kgpvkdl_ma,
        tu_ngay: form.tu_ngay,
        den_ngay: form.den_ngay,
        soluongton: form.soluongton,
      };
      if (String(form.sovetoida).trim() !== '') payload.sovetoida = form.sovetoida;
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterModal open={open} title="Mở bán tồn vé theo dải ngày" onClose={onClose} maxWidth="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-500">
          Áp dụng cho mỗi ngày trong khoảng đã chọn (tối đa 90 ngày/lần). Số lượng tồn không vượt số vé tối đa
          trong ngày của sản phẩm.
        </p>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Đối tượng vé *</label>
          <select required value={form.dtv_ma || ''} onChange={set('dtv_ma')} className={INPUT}>
            <option value="">— Chọn đối tượng vé —</option>
            {(options?.dtv || []).map((x) => (
              <option key={x.dtv_ma} value={x.dtv_ma}>{x.dtv_ten}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Khung giờ phục vụ *</label>
          <select required value={form.kgpvkdl_ma || ''} onChange={set('kgpvkdl_ma')} className={INPUT}>
            <option value="">— Chọn khung giờ —</option>
            {kgOptions.map((x) => (
              <option key={x.kgpvkdl_ma} value={x.kgpvkdl_ma}>{x.kgpvkdl_ten}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Từ ngày *</label>
            <input type="date" required value={form.tu_ngay || ''} onChange={set('tu_ngay')} className={INPUT} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Đến ngày *</label>
            <input type="date" required value={form.den_ngay || ''} onChange={set('den_ngay')} className={INPUT} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Số lượng tồn *</label>
            <input type="number" min="0" required value={form.soluongton || ''} onChange={set('soluongton')} className={INPUT} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Vé tối đa / ngày</label>
            <input type="number" min="0" value={form.sovetoida || ''} onChange={set('sovetoida')} placeholder="Mặc định theo sản phẩm" className={INPUT} />
          </div>
        </div>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2.5">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold">Hủy</button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-brand-700 text-white text-sm font-semibold disabled:opacity-60">
            {saving ? 'Đang lưu...' : 'Mở bán'}
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
