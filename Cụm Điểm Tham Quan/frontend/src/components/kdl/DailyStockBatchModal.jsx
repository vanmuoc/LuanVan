import { useEffect, useMemo, useState } from 'react';
import { CenterModal } from '../common/CenterModal';
import { toApiError } from '../../config/http';
import { addDaysISO, formatShiftRange, todayVnStr } from '../../utils/priceScheduleUtils';

const INPUT =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';

/** Điều chỉnh tồn vé ngoại lệ theo dải ngày (tối đa 90 ngày/lần); mặc định tồn đã tự động bằng Số vé tối đa. */
export function DailyStockBatchModal({ open, detail, options, prefill = null, onClose, onSubmit }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const kgOptions = useMemo(
    () => (options?.khung_gio || []).filter((x) => (detail?.kgpvkdl_ma || []).includes(x.kgpvkdl_ma)),
    [options, detail]
  );
  const maxDefault = detail?.dvkdl_sovetoidatrongngay ?? detail?.dtq_sovetoidatrongngay ?? '';

  useEffect(() => {
    if (open) {
      const tu = prefill?.ngay || todayVnStr();
      const den = prefill?.ngay || addDaysISO(tu, 6);
      setForm({
        dtv_ma: prefill?.dtv_ma || options?.dtv?.[0]?.dtv_ma || '',
        kgpvkdl_ma: prefill?.kgpvkdl_ma || kgOptions[0]?.kgpvkdl_ma || '',
        tu_ngay: tu,
        den_ngay: den,
        soluongton: prefill?.ton !== undefined ? String(prefill.ton) : String(maxDefault),
        sovetoida: '',
      });
      setError('');
    }
  }, [open, detail, prefill, kgOptions, options?.dtv, maxDefault]);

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
      if (String(form.sovetoida || '').trim() !== '') payload.sovetoida = form.sovetoida;
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterModal open={open} title="Điều chỉnh tồn vé ngoại lệ theo ngày" onClose={onClose} maxWidth="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs sm:text-sm text-slate-500">
          Mặc định mọi khung giờ &amp; đối tượng vé đã có giá luôn tự động mở bán với số lượng tồn bằng <strong>Số vé tối đa ({maxDefault || 'theo sản phẩm'})</strong>. Dùng hộp thoại này khi bạn cần giảm tồn hoặc tạm khóa bán (0 vé) cho các ngày cụ thể.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <option key={x.kgpvkdl_ma} value={x.kgpvkdl_ma}>
                  {x.kgpvkdl_ten} ({formatShiftRange(x.kgpvkdl_batdau, x.kgpvkdl_ketthuc)})
                </option>
              ))}
            </select>
          </div>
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
            <label className="block text-sm font-semibold text-slate-700 mb-1">Số lượng vé mở bán *</label>
            <input type="number" min="0" required value={form.soluongton ?? ''} onChange={set('soluongton')} className={INPUT} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Trần vé/ngày (ngày mới)</label>
            <input type="number" min="1" value={form.sovetoida || ''} onChange={set('sovetoida')} placeholder={maxDefault ? `Mặc định: ${maxDefault}` : 'Theo sản phẩm'} className={INPUT} />
          </div>
        </div>
        {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2.5">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold">Hủy</button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60">
            {saving ? 'Đang lưu...' : 'Lưu lịch mở bán'}
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
