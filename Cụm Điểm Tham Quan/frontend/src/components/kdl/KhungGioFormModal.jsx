import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { toApiError } from '../../config/http';

const INPUT =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500';

/** Hộp thoại thêm / sửa Khung giờ phục vụ gắn riêng cho 1 Dịch vụ hoặc 1 Điểm tham quan. */
export function KhungGioFormModal({
  open, item, defaultLoai = 'dich-vu', defaultProductMa = '', dichVuList = [], dtqList = [], onClose, onSubmit,
}) {
  const isEdit = Boolean(item);
  const lockedTime = Boolean(item?.da_phat_sinh_lich_trinh);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (item) {
      setForm({
        loai: item.loai || 'dich-vu',
        san_pham_ma: item.dvkdl_ma || item.dtq_ma || '',
        kgpvkdl_ten: item.kgpvkdl_ten || '',
        kgpvkdl_batdau: String(item.kgpvkdl_batdau || '').slice(0, 5),
        kgpvkdl_ketthuc: String(item.kgpvkdl_ketthuc || '').slice(0, 5),
        kgpvkdl_trangthai: item.kgpvkdl_trangthai === false ? 'false' : 'true',
        kgpvkdl_mota: item.kgpvkdl_mota || '',
      });
    } else {
      const initLoai = defaultLoai === 'diem-tham-quan' ? 'diem-tham-quan' : 'dich-vu';
      setForm({
        loai: initLoai, san_pham_ma: defaultProductMa || '', kgpvkdl_ten: '',
        kgpvkdl_batdau: '08:00', kgpvkdl_ketthuc: '17:00', kgpvkdl_trangthai: 'true', kgpvkdl_mota: '',
      });
    }
    setError('');
  }, [open, item, defaultLoai, defaultProductMa]);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const productOpts = form.loai === 'diem-tham-quan'
    ? dtqList.map((x) => ({ ma: x.dtq_ma, ten: x.dtq_ten }))
    : dichVuList.map((x) => ({ ma: x.dvkdl_ma, ten: x.dvkdl_ten }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        kgpvkdl_ten: String(form.kgpvkdl_ten || '').trim(),
        kgpvkdl_batdau: form.kgpvkdl_batdau,
        kgpvkdl_ketthuc: form.kgpvkdl_ketthuc,
        kgpvkdl_mota: String(form.kgpvkdl_mota || '').trim(),
        kgpvkdl_trangthai: String(form.kgpvkdl_trangthai) !== 'false',
        ...(isEdit ? {} : { loai: form.loai, san_pham_ma: form.san_pham_ma }),
      };
      await onSubmit(payload);
      onClose();
    } catch (err) { setError(toApiError(err).message); }
    finally { setSaving(false); }
  };

  return (
    <CenterModal open={open} title={isEdit ? 'Chỉnh sửa khung giờ phục vụ' : 'Thêm khung giờ phục vụ riêng'} onClose={onClose} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {isEdit ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 space-y-1">
            <span className="block text-xs font-semibold text-slate-500">Áp dụng riêng cho (cố định)</span>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${item.loai === 'dich-vu' ? 'bg-ocean-50 text-ocean-700' : 'bg-indigo-50 text-indigo-700'}`}>{item.loai_ten}</span>
              <EntityNewTabLink type={item.loai} slug={item.san_pham_slug} label={item.san_pham_ten || 'Sản phẩm'} className="text-sm font-bold" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Áp dụng cho loại *</label>
              <select value={form.loai || 'dich-vu'} onChange={(e) => setForm((p) => ({ ...p, loai: e.target.value, san_pham_ma: '' }))} className={INPUT}>
                <option value="dich-vu">Dịch vụ</option>
                <option value="diem-tham-quan">Điểm tham quan</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Chọn sản phẩm *</label>
              <select required value={form.san_pham_ma || ''} onChange={set('san_pham_ma')} className={INPUT}>
                <option value="">— Chọn {form.loai === 'diem-tham-quan' ? 'điểm tham quan' : 'dịch vụ'} —</option>
                {productOpts.map((p) => <option key={p.ma} value={p.ma}>{p.ten}</option>)}
              </select>
            </div>
          </div>
        )}
        {lockedTime && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 flex items-start gap-2">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Khung giờ này đã phát sinh trong lịch trình nên <strong>giờ bắt đầu &amp; kết thúc</strong> được khóa cố định. Bạn vẫn có thể sửa tên, mô tả hoặc trạng thái.</span>
          </div>
        )}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Tên khung giờ *</label>
          <input required value={form.kgpvkdl_ten || ''} onChange={set('kgpvkdl_ten')} placeholder="Ví dụ: Ca sáng" className={INPUT} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Giờ bắt đầu *</label>
            <input type="time" required disabled={lockedTime} value={form.kgpvkdl_batdau || ''} onChange={set('kgpvkdl_batdau')} className={INPUT} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Giờ kết thúc *</label>
            <input type="time" required disabled={lockedTime} value={form.kgpvkdl_ketthuc || ''} onChange={set('kgpvkdl_ketthuc')} className={INPUT} />
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Trạng thái phục vụ</label>
          <select value={form.kgpvkdl_trangthai || 'true'} onChange={set('kgpvkdl_trangthai')} className={INPUT}>
            <option value="true">Đang hoạt động</option>
            <option value="false">Ngừng phục vụ</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1">Mô tả</label>
          <textarea rows={2} value={form.kgpvkdl_mota || ''} onChange={set('kgpvkdl_mota')} placeholder="Ghi chú thêm về khung giờ (tùy chọn)..." className={INPUT} />
        </div>
        {error && <p className="text-sm font-medium text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2.5 pt-1">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold">Hủy</button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-60">{saving ? 'Đang lưu...' : isEdit ? 'Lưu cập nhật' : 'Thêm khung giờ'}</button>
        </div>
      </form>
    </CenterModal>
  );
}
