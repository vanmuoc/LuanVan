import { CalendarPlus, Loader2 } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';

const field =
  'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';
const todayVN = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

const TITLES = {
  create: 'Tạo lịch trình mới',
  rename: 'Sửa lịch trình',
  clone: 'Nhân bản lịch trình',
};
const SUBMITS = { create: 'Tạo lịch trình', rename: 'Lưu thay đổi', clone: 'Nhân bản' };

/** Modal tạo / đổi tên / nhân bản lịch trình (chọn ngày bắt đầu mới khi nhân bản). */
export function ItineraryFormDialog({ dialog, form, setForm, saving, errMsg, onClose, onSubmit }) {
  return (
    <CenterModal
      open={Boolean(dialog)}
      title={dialog ? TITLES[dialog.mode] : ''}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      {dialog && (
        <form onSubmit={onSubmit} className="space-y-3.5">
          <div className="grid gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Tên lịch trình</label>
            <input
              className={field}
              value={form.lt_ten}
              maxLength={100}
              required={dialog.mode !== 'clone'}
              onChange={(e) => setForm((prev) => ({ ...prev, lt_ten: e.target.value }))}
              placeholder="VD: Đà Lạt 3N2Đ cùng gia đình"
            />
          </div>

          {dialog.mode === 'clone' ? (
            <div className="grid gap-1.5">
              <label className="text-xs font-semibold text-slate-600">Ngày bắt đầu mới</label>
              <input
                type="date"
                className={field}
                min={todayVN()}
                value={form.ngay_bat_dau_moi}
                onChange={(e) => setForm((prev) => ({ ...prev, ngay_bat_dau_moi: e.target.value }))}
                required
              />
              <p className="text-xs text-slate-500">
                Các ngày dự kiến sẽ được tịnh tiến theo ngày bắt đầu mới; mục ngừng bán/chưa mở tồn sẽ bị bỏ qua.
              </p>
            </div>
          ) : (
            <div className="grid gap-1.5">
              <label className="text-xs font-semibold text-slate-600">Mô tả (tùy chọn)</label>
              <textarea
                className={`${field} min-h-[72px]`}
                value={form.lt_mota}
                maxLength={2000}
                onChange={(e) => setForm((prev) => ({ ...prev, lt_mota: e.target.value }))}
              />
            </div>
          )}

          {errMsg && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{errMsg}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarPlus className="w-4 h-4" />}
              {SUBMITS[dialog.mode]}
            </button>
          </div>
        </form>
      )}
    </CenterModal>
  );
}
