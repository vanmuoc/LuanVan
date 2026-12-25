import { useState } from 'react';
import { CenterModal } from '../common/CenterModal';
import { toApiError } from '../../config/http';
import { formatDateTimeVN } from '../../utils/formatters';

export function ChietKhauHistoryModal({ open, node, history = [], loading, onClose, onSubmit }) {
  const [phantram, setPhantram] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const num = Number(phantram);
    if (!String(phantram).trim() || !Number.isFinite(num) || num < 0 || num > 100) {
      setError('Phần trăm chiết khấu phải là số từ 0 đến 100');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit(node, num.toFixed(2));
      setPhantram('');
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <CenterModal
      open={open}
      title={`% Chiết khấu sàn · ${node?.ndv_ten || ''}`}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <p className="text-sm font-semibold text-slate-800">Thêm mốc chiết khấu mới</p>
          <p className="text-xs text-slate-500">
            Mỗi lần cập nhật là một mốc lịch sử mới (không sửa/xóa mốc cũ). Mốc mới nhất là mức đang áp dụng.
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={phantram}
              onChange={(e) => setPhantram(e.target.value)}
              placeholder="Ví dụ: 12.5"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
            <span className="text-sm font-semibold text-slate-600">%</span>
            <button
              type="submit"
              disabled={saving}
              className="touch-target px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold disabled:opacity-60"
            >
              {saving ? 'Đang lưu...' : 'Lưu mốc mới'}
            </button>
          </div>
          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
        </form>

        <div>
          <p className="text-sm font-semibold text-slate-800 mb-2">Lịch sử mốc áp dụng</p>
          {loading ? (
            <p className="text-sm text-slate-500">Đang tải lịch sử...</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có mốc chiết khấu nào được cấu hình.</p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold">Thời điểm áp dụng</th>
                    <th className="px-4 py-2.5 text-left font-semibold">% Chiết khấu</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((row) => (
                    <tr key={row.pcks_thoidiem} className="border-t border-slate-100">
                      <td className="px-4 py-2.5 text-slate-700">
                        {formatDateTimeVN(row.pcks_thoidiem)}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">
                        {Number(row.pcks_phantram).toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </CenterModal>
  );
}
