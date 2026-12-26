import { Loader2 } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { formatCurrencyVND } from '../../utils/formatters';

const field =
  'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';
const todayVN = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

/** Modal sửa ngày/giờ đến, số lượng vé và ghi chú của một mục trong lịch trình. */
export function ItineraryItemEditDialog({ editing, editForm, setEditForm, saving, errMsg, onClose, onSubmit }) {
  return (
    <CenterModal open={Boolean(editing)} title="Sửa mục lịch trình" onClose={onClose} maxWidth="max-w-md">
      {editing && (
        <form onSubmit={onSubmit} className="space-y-3.5">
          <div className="rounded-xl bg-slate-50 px-3 py-2.5 space-y-0.5">
            <EntityNewTabLink
              type={editing.item.loai}
              slug={editing.item.slug}
              label={editing.item.ten}
              className="text-sm font-semibold"
            />
            <p className="text-xs text-slate-500">
              {editing.item.dtv_ten} · {editing.item.kgpvkdl_ten} ({editing.item.gio_bat_dau}–
              {editing.item.gio_ket_thuc})
            </p>
            <p className="text-xs font-medium text-brand-800 tabular-nums">
              {formatCurrencyVND(editing.item.dongia)} / vé
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-semibold text-slate-600">Ngày đến</label>
              <input
                type="date"
                className={field}
                min={todayVN()}
                value={editForm.ngay}
                onChange={(e) => setEditForm((prev) => ({ ...prev, ngay: e.target.value }))}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-semibold text-slate-600">Giờ đến</label>
              <input
                type="time"
                className={field}
                value={editForm.gio}
                onChange={(e) => setEditForm((prev) => ({ ...prev, gio: e.target.value }))}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-semibold text-slate-600">Số lượng vé</label>
              <input
                type="number"
                min={1}
                className={field}
                value={editForm.soluong}
                onChange={(e) => setEditForm((prev) => ({ ...prev, soluong: e.target.value }))}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-semibold text-slate-600">Ghi chú</label>
              <input
                className={field}
                value={editForm.ghichu}
                maxLength={500}
                onChange={(e) => setEditForm((prev) => ({ ...prev, ghichu: e.target.value }))}
              />
            </div>
          </div>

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
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} Lưu thay đổi
            </button>
          </div>
        </form>
      )}
    </CenterModal>
  );
}
