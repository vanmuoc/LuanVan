import { useEffect, useState } from 'react';
import { CenterModal } from '../common/CenterModal';
import { CheckboxMultiSelect } from '../common/CheckboxMultiSelect';
import { KdlProductMediaEditor } from './KdlProductMediaEditor';
import { ProductInlineShiftsEditor } from './ProductInlineShiftsEditor';
import { toApiError } from '../../config/http';
import { buildProductForm, buildProductPayload } from '../../utils/kdlProductForm';

const INPUT =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-1">{label}</label>
      {children}
    </div>
  );
}

/** Form dùng chung tạo/cập nhật Dịch vụ (kind='dv') và Điểm tham quan (kind='dtq'). */
export function ProductFormModal({ open, kind, item, options, onClose, onSubmit, onAddMedia, onRemoveMedia }) {
  const isDv = kind === 'dv';
  const [form, setForm] = useState(buildProductForm(kind, item));
  const [pendingImages, setPendingImages] = useState([]);
  const [pendingVideos, setPendingVideos] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(buildProductForm(kind, item));
      setPendingImages([]);
      setPendingVideos([]);
      setError('');
    }
  }, [open, kind, item]);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const ma = item?.[isDv ? 'dvkdl_ma' : 'dtq_ma'];
  const label = isDv ? 'dịch vụ' : 'điểm tham quan';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const base = buildProductPayload(kind, form);
      const payload = ma ? base : { ...base, images: pendingImages, videos: pendingVideos };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterModal open={open} title={item ? `Cập nhật ${label}` : `Thêm ${label}`} onClose={onClose} maxWidth="max-w-2xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={`Tên ${label} *`}>
          <input required value={form.ten} onChange={set('ten')} className={INPUT} />
        </Field>
        <Field label="Mô tả">
          <textarea rows={2} value={form.mota} onChange={set('mota')} className={INPUT} />
        </Field>
        <Field label="Số vé tối đa / ngày *">
          <input type="number" min="1" required value={form.sove} onChange={set('sove')} className={INPUT} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Danh mục *">
            <select required value={form.danh_muc} onChange={set('danh_muc')} className={INPUT}>
              <option value="">— Chọn danh mục —</option>
              {(options?.danh_muc || []).map((x) => (
                <option key={x[isDv ? 'dmdvkdl_ma' : 'dmdtq_ma']} value={x[isDv ? 'dmdvkdl_ma' : 'dmdtq_ma']}>
                  {x[isDv ? 'dmdvkdl_ten' : 'dmdtq_ten']}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Loại *">
            <select required value={form.loai} onChange={set('loai')} className={INPUT}>
              <option value="">— Chọn loại —</option>
              {(options?.loai || []).map((x) => (
                <option key={x[isDv ? 'ldvkql_ma' : 'ldtq_ma']} value={x[isDv ? 'ldvkql_ma' : 'ldtq_ma']}>
                  {x[isDv ? 'ldvkql_ten' : 'ldtq_ten']}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Ngành dịch vụ (chỉ chọn ngành lá) *">
          <select required value={form.nganh} onChange={set('nganh')} className={INPUT}>
            <option value="">— Chọn ngành lá —</option>
            {(options?.nganh || []).map((x) => (
              <option key={x.ndv_ma} value={x.ndv_ma}>{x.ndv_ten}</option>
            ))}
          </select>
        </Field>
        <Field label={isDv ? 'Khu dịch vụ (chọn nhiều) *' : 'Khu dịch vụ *'}>
          <CheckboxMultiSelect options={options?.kdv} value={form.kdv} onChange={(kdv) => setForm((p) => ({ ...p, kdv }))} optionValue="kdv_ma" optionLabel="kdv_ten" />
        </Field>
        <Field label="Khung giờ phục vụ riêng *">
          <ProductInlineShiftsEditor shifts={form.khung_gio} onChange={(khung_gio) => setForm((p) => ({ ...p, khung_gio }))} />
        </Field>
        <KdlProductMediaEditor
          item={item}
          ma={ma}
          isDv={isDv}
          pendingImages={pendingImages}
          pendingVideos={pendingVideos}
          onPendingChange={(imgs, vids) => {
            setPendingImages(imgs);
            setPendingVideos(vids);
          }}
          onAddMedia={onAddMedia}
          onRemoveMedia={onRemoveMedia}
        />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2.5 pt-1">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold">Hủy</button>
          <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-brand-700 text-white text-sm font-semibold disabled:opacity-60">
            {saving ? 'Đang lưu...' : 'Lưu'}
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
