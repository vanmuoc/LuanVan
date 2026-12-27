import { useEffect, useState } from 'react';
import { toApiError } from '../../config/http';
import { formatDateTimeVN } from '../../utils/formatters';

/** ISO (UTC) -> giá trị `datetime-local` theo giờ Việt Nam. */
function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const text = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(d);
  return text.replace(' ', 'T');
}

function defaultSchedule() {
  return toLocalInput(new Date(Date.now() + 48 * 3600 * 1000).toISOString());
}

export function ChietKhauForm({ impact, editing, saving, onSubmit, onCancelEdit }) {
  const [phantram, setPhantram] = useState('');
  const [mode, setMode] = useState('now');
  const [thoidiem, setThoidiem] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (editing) {
      setPhantram(String(editing.pcks_phantram));
      setThoidiem(toLocalInput(editing.pcks_thoidiem));
      setMode('schedule');
    } else {
      setPhantram('');
      setThoidiem('');
      setMode('now');
    }
    setError('');
  }, [editing]);

  const pickMode = (next) => {
    setMode(next);
    if (next === 'schedule' && !thoidiem) setThoidiem(defaultSchedule());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const num = Number(phantram);
    if (!String(phantram).trim() || !Number.isFinite(num) || num < 0 || num > 100) {
      setError('Phần trăm chiết khấu phải là số từ 0 đến 100');
      return;
    }
    if (mode === 'schedule' && !thoidiem) {
      setError('Vui lòng chọn thời điểm bắt đầu áp dụng');
      return;
    }
    setError('');
    try {
      await onSubmit({
        pcks_phantram: num.toFixed(2),
        pcks_thoidiem: mode === 'schedule' ? `${thoidiem}:00` : null,
      });
      if (!editing) setPhantram('');
    } catch (err) {
      setError(toApiError(err).message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-800">
          {editing ? `Sửa mốc ${formatDateTimeVN(editing.pcks_thoidiem)}` : 'Thêm mốc chiết khấu mới'}
        </p>
        {editing && (
          <button type="button" onClick={onCancelEdit} className="text-xs font-semibold text-slate-500 hover:text-slate-700">
            Hủy sửa
          </button>
        )}
      </div>
      <p className="text-xs text-slate-500">
        Mỗi lần lưu là một mốc lịch sử mới. Trước thời điểm áp dụng, hệ thống vẫn dùng mức hiện hành.
      </p>
      <div className="flex items-center gap-2">
        <input
          type="number" min="0" max="100" step="0.01" value={phantram}
          onChange={(e) => setPhantram(e.target.value)}
          placeholder="Ví dụ: 12.5"
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
        />
        <span className="text-sm font-semibold text-slate-600">%</span>
      </div>
      {!editing && (
        <div className="inline-flex bg-white border border-slate-200 p-1 rounded-xl">
          <button
            type="button" onClick={() => pickMode('now')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${mode === 'now' ? 'bg-brand-700 text-white' : 'text-slate-600'}`}
          >
            Áp dụng ngay
          </button>
          <button
            type="button" onClick={() => pickMode('schedule')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${mode === 'schedule' ? 'bg-brand-700 text-white' : 'text-slate-600'}`}
          >
            Hẹn ngày
          </button>
        </div>
      )}
      {mode === 'schedule' && (
        <label className="block text-xs font-semibold text-slate-600">
          Thời điểm bắt đầu áp dụng (giờ Việt Nam, tối thiểu sau 24 giờ)
          <input
            type="datetime-local" value={thoidiem} required
            onChange={(e) => setThoidiem(e.target.value)}
            className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
        </label>
      )}
      {impact && (
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs text-slate-600 space-y-1">
          <p className="font-semibold text-slate-700">Phạm vi thông báo</p>
          <p>
            Sẽ gửi thông báo đến <strong>{impact.so_kdl_nhan ?? 0}</strong> KDL ·{' '}
            {impact.so_dich_vu ?? 0} dịch vụ · {impact.so_diem_tham_quan ?? 0} điểm tham quan.
          </p>
          {(impact.kdl_ten || []).length > 0 ? (
            <p className="text-slate-500">
              Gồm: {impact.kdl_ten.slice(0, 5).join(', ')}
              {impact.kdl_ten.length > 5 ? ` và ${impact.kdl_ten.length - 5} KDL khác` : ''}.
            </p>
          ) : (
            <p className="text-amber-600">Chưa có KDL nào dùng ngành này nên sẽ không gửi thông báo.</p>
          )}
        </div>
      )}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
      <div className="flex justify-end">
        <button
          type="submit" disabled={saving}
          className="touch-target px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold disabled:opacity-60"
        >
          {saving ? 'Đang lưu...' : editing ? 'Cập nhật & gửi thông báo' : 'Lưu & gửi thông báo'}
        </button>
      </div>
    </form>
  );
}
