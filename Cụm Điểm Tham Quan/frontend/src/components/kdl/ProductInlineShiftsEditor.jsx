import { Lock, Plus, Trash2 } from 'lucide-react';
import { createDraftShift, getShiftKey } from '../../utils/kdlProductForm';

const INPUT =
  'w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500';

/** Bảng thêm / sửa / xóa khung giờ riêng của từng Dịch vụ hoặc Điểm tham quan ngay trong form. */
export function ProductInlineShiftsEditor({ shifts = [], onChange }) {
  const activeCount = shifts.filter((s) => s.kgpvkdl_trangthai !== false).length;
  const updateAt = (idx, patch) => onChange(shifts.map((s, i) => (i === idx ? { ...s, ...patch } : s)));

  const handleAdd = () => {
    if (shifts.length >= 20) return;
    onChange([...shifts, createDraftShift({ kgpvkdl_ten: `Ca phục vụ ${shifts.length + 1}` })]);
  };

  const handleRemoveOrStop = (idx) => {
    const target = shifts[idx];
    if (target.kgpvkdl_trangthai !== false && activeCount <= 1) return;
    if (target.da_phat_sinh_lich_trinh) return updateAt(idx, { kgpvkdl_trangthai: false });
    onChange(shifts.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-500">
          Đang hoạt động: <strong className="text-brand-700">{activeCount}</strong>/{shifts.length} khung giờ riêng
        </span>
        <button
          type="button"
          onClick={handleAdd}
          disabled={shifts.length >= 20}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" /> Thêm khung giờ
        </button>
      </div>

      <div className="space-y-2.5">
        {shifts.map((s, idx) => {
          const key = getShiftKey(s) || idx;
          const locked = Boolean(s.da_phat_sinh_lich_trinh);
          const isActive = s.kgpvkdl_trangthai !== false;
          const isLastActive = isActive && activeCount <= 1;
          const invalidRange = s.kgpvkdl_batdau && s.kgpvkdl_ketthuc && s.kgpvkdl_ketthuc <= s.kgpvkdl_batdau;
          const btnTitle = isLastActive
            ? 'Sản phẩm phải có ít nhất 1 khung giờ đang hoạt động'
            : locked ? 'Khung giờ đã có lịch trình — bấm để chuyển sang Ngừng phục vụ' : 'Xóa khung giờ này';

          return (
            <div key={key} className={`rounded-xl border p-3 space-y-2 ${isActive ? 'border-slate-200 bg-slate-50/60' : 'border-slate-200 bg-slate-100/70 opacity-85'}`}>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tên khung giờ *</label>
                  <input required value={s.kgpvkdl_ten} onChange={(e) => updateAt(idx, { kgpvkdl_ten: e.target.value })} placeholder="Ví dụ: Ca sáng" className={INPUT} />
                </div>
                <div className="grid grid-cols-2 gap-2 sm:col-span-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Bắt đầu *</label>
                    <input type="time" required disabled={locked} value={s.kgpvkdl_batdau} onChange={(e) => updateAt(idx, { kgpvkdl_batdau: e.target.value })} className={INPUT} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Kết thúc *</label>
                    <input type="time" required disabled={locked} value={s.kgpvkdl_ketthuc} onChange={(e) => updateAt(idx, { kgpvkdl_ketthuc: e.target.value })} className={INPUT} />
                  </div>
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Trạng thái</label>
                  <select value={isActive ? 'true' : 'false'} onChange={(e) => updateAt(idx, { kgpvkdl_trangthai: e.target.value === 'true' })} className={INPUT}>
                    <option value="true">Đang hoạt động</option>
                    <option value="false" disabled={isLastActive}>Ngừng phục vụ {isLastActive ? '(cần >= 1 ca bật)' : ''}</option>
                  </select>
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  {!(locked && !isActive) && (
                    <button type="button" disabled={isLastActive} onClick={() => handleRemoveOrStop(idx)} title={btnTitle} className="inline-flex items-center justify-center px-2.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input value={s.kgpvkdl_mota || ''} onChange={(e) => updateAt(idx, { kgpvkdl_mota: e.target.value })} placeholder="Mô tả ngắn cho khung giờ (tùy chọn)..." className={`${INPUT} flex-1 min-w-[180px]`} />
                {locked && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                    <Lock className="w-3 h-3" /> Đã có lịch trình (khóa sửa giờ &amp; xóa cứng)
                  </span>
                )}
              </div>
              {invalidRange && <p className="text-[11px] font-semibold text-rose-600">Giờ kết thúc phải lớn hơn giờ bắt đầu trong cùng ngày.</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
