import { CalendarPlus, Loader2 } from 'lucide-react';
import { ItineraryPickerFields, QuickPickSummary } from './ItineraryPickerFields';

const field =
  'w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400';

export function AddToItineraryForm({
  isQuick,
  quickInfo,
  soluong,
  setSoluong,
  options,
  itineraries,
  ltToken,
  onLtTokenChange,
  newName,
  onNewNameChange,
  ghichu,
  setGhichu,
  errMsg,
  saving,
  busy,
  quickReady,
  onSubmit,
  onCancel,
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-3.5">
      {isQuick && <QuickPickSummary quick={quickInfo} soluong={soluong} />}

      <div className="grid gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Lịch trình</label>
        <select className={field} value={ltToken} onChange={(e) => onLtTokenChange(e.target.value)}>
          {itineraries.map((lt) => (
            <option key={lt.lt_token} value={lt.lt_token}>
              {lt.lt_ten} ({lt.so_luong} mục)
            </option>
          ))}
          <option value="__new">+ Tạo lịch trình mới</option>
        </select>
        {ltToken === '__new' && (
          <input
            className={field}
            value={newName}
            onChange={(e) => onNewNameChange(e.target.value)}
            maxLength={100}
            placeholder="Tên lịch trình mới (VD: Đà Lạt 3N2Đ)"
          />
        )}
      </div>

      {isQuick ? (
        <div className="grid gap-1.5">
          <label className="text-xs font-semibold text-slate-600">Số lượng vé</label>
          <input
            type="number"
            min={1}
            max={Math.max(1, quickInfo?.conLai || 1)}
            className={field}
            value={soluong}
            onChange={(e) => setSoluong(e.target.value)}
            required
          />
        </div>
      ) : (
        <ItineraryPickerFields {...options} soluong={soluong} setSoluong={setSoluong} />
      )}

      <div className="grid gap-1.5">
        <label className="text-xs font-semibold text-slate-600">Ghi chú (tùy chọn)</label>
        <textarea
          className={`${field} min-h-[64px]`}
          value={ghichu}
          maxLength={500}
          onChange={(e) => setGhichu(e.target.value)}
          placeholder="VD: Đoàn có trẻ nhỏ, cần hỗ trợ thêm..."
        />
      </div>

      {errMsg && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{errMsg}</p>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={saving || busy || !quickReady}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarPlus className="w-4 h-4" />}
          Thêm vào lịch trình
        </button>
      </div>
    </form>
  );
}
