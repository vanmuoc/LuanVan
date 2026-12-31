import { useState } from 'react';
import { FileWarning, Plus } from 'lucide-react';
import { useKdlPhiHuy } from '../../hooks/useKdlConfig';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { EmptyState, ErrorState } from '../../components/common/EmptyState';
import { CenterModal } from '../../components/common/CenterModal';
import { formatDateTimeVN } from '../../utils/formatters';

const EMPTY = { pphd_kdl_ten: '', pphd_kdl_phantram: '', pphd_kdl_thoigiandoi: '', pphd_kdl_mota: '' };
const INPUT_CLS =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none';

function formatCutoffLabel(value) {
  if (value === null || value === undefined) return 'Không giới hạn (chỉ cần trước giờ nhận vé)';
  if (Number(value) === 0) return 'Được hủy đến sát giờ nhận vé';
  return `Ngừng cho hủy từ ${Number(value)} giờ trước giờ nhận vé`;
}

function formatCutoffShort(value) {
  if (value === null || value === undefined) return 'Không giới hạn';
  if (Number(value) === 0) return 'Đến sát giờ nhận vé';
  return `Trước giờ nhận vé ${Number(value)} giờ`;
}

export default function KdlPhiHuyPage() {
  const { items, current, loading, error, reload, create } = useKdlPhiHuy();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  if (loading) return <PageSkeleton rows={3} />;
  if (error) return <ErrorState message={error.message} onRetry={reload} />;

  const openCreate = () => {
    setForm(
      current
        ? {
            pphd_kdl_ten: '',
            pphd_kdl_phantram: String(current.pphd_kdl_phantram ?? ''),
            pphd_kdl_thoigiandoi: String(current.pphd_kdl_thoigiandoi ?? ''),
            pphd_kdl_mota: '',
          }
        : EMPTY
    );
    setOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create({
        pphd_kdl_ten: form.pphd_kdl_ten,
        pphd_kdl_phantram: form.pphd_kdl_phantram,
        pphd_kdl_thoigiandoi: form.pphd_kdl_thoigiandoi === '' ? null : form.pphd_kdl_thoigiandoi,
        pphd_kdl_mota: form.pphd_kdl_mota,
      });
      setOpen(false);
      toast.success('Đã ghi nhận chính sách phí hủy mới');
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <FileWarning className="w-6 h-6 text-brand-700" />
            <span>Chính sách phí hủy đơn</span>
          </h1>
          <p className="text-sm text-slate-500">
            Mỗi lần cập nhật là một mốc lịch sử mới; bản ghi mới nhất là chính sách đang áp dụng. Không thể
            sửa hoặc xóa các mốc cũ.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="touch-target inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Cập nhật chính sách</span>
        </button>
      </div>

      {current ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Chính sách hiện hành</p>
          <h2 className="text-lg font-bold text-slate-900">{current.pphd_kdl_ten}</h2>
          <div className="flex flex-wrap gap-x-8 gap-y-1 text-sm text-slate-600">
            <p>
              Phí hủy khi đơn đã thanh toán:{' '}
              <span className="font-semibold text-rose-600">
                {Number(current.pphd_kdl_phantram).toFixed(2)}%
              </span>
            </p>
            <p>
              Thời điểm ngừng cho phép hủy:{' '}
              <span className="font-semibold text-slate-800">
                {formatCutoffLabel(current.pphd_kdl_thoigiandoi)}
              </span>
            </p>
            <p>Áp dụng từ: {formatDateTimeVN(current.pphd_kdl_thoigian)}</p>
          </div>
          <p className="text-xs text-slate-500">
            * Đơn đang Chờ thanh toán luôn được hủy miễn phí (0đ). Đơn Đã thanh toán chỉ được hủy trước mốc thời gian trên, trước giờ nhận vé dự kiến và chưa check-in vé nào. Đơn thanh toán khi đã nằm trong khoảng thời gian này sẽ không thể hủy.
          </p>
          {current.pphd_kdl_mota && <p className="text-sm text-slate-500">{current.pphd_kdl_mota}</p>}
        </div>
      ) : (
        <EmptyState
          title="Chưa có chính sách phí hủy"
          description="Thiết lập chính sách đầu tiên để quy định mức phí khi khách hủy đơn."
        />
      )}

      <div>
        <h3 className="text-base font-bold text-slate-900 mb-2">Lịch sử các mốc chính sách</h3>
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">Chưa có mốc nào.</p>
        ) : (
          <div className="overflow-x-auto bg-white border border-slate-200 rounded-2xl">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Thời điểm</th>
                  <th className="px-4 py-3 text-left font-semibold">Tên chính sách</th>
                  <th className="px-4 py-3 text-left font-semibold">% Phí hủy</th>
                  <th className="px-4 py-3 text-left font-semibold">Thời hạn hủy trước giờ nhận vé</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.pphd_kdl_ma} className="border-t border-slate-100">
                    <td className="px-4 py-3 text-slate-700">{formatDateTimeVN(row.pphd_kdl_thoigian)}</td>
                    <td className="px-4 py-3 text-slate-700">{row.pphd_kdl_ten}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {Number(row.pphd_kdl_phantram).toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {formatCutoffShort(row.pphd_kdl_thoigiandoi)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CenterModal open={open} title="Cập nhật chính sách phí hủy" onClose={() => setOpen(false)}>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Tên chính sách *</label>
            <input
              type="text"
              required
              maxLength={100}
              value={form.pphd_kdl_ten}
              onChange={(e) => setForm((f) => ({ ...f, pphd_kdl_ten: e.target.value }))}
              placeholder="Ví dụ: Hủy trước giờ nhận vé 24 giờ"
              className={INPUT_CLS}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">% Phí hủy *</label>
              <input
                type="number"
                required
                min="0"
                max="100"
                step="0.01"
                value={form.pphd_kdl_phantram}
                onChange={(e) => setForm((f) => ({ ...f, pphd_kdl_phantram: e.target.value }))}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Số giờ ngừng cho hủy trước giờ nhận vé
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.pphd_kdl_thoigiandoi}
                onChange={(e) => setForm((f) => ({ ...f, pphd_kdl_thoigiandoi: e.target.value }))}
                placeholder="Ví dụ: 24 (để trống = không giới hạn)"
                className={INPUT_CLS}
              />
              <p className="mt-1 text-xs text-slate-500">
                Để trống: hủy miễn trước giờ nhận vé. Nhập 0: hủy đến sát giờ. Nhập 24: từ 24 giờ trước giờ nhận vé trở đi sẽ không được hủy.
              </p>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Mô tả</label>
            <textarea
              rows={3}
              maxLength={2000}
              value={form.pphd_kdl_mota}
              onChange={(e) => setForm((f) => ({ ...f, pphd_kdl_mota: e.target.value }))}
              className={INPUT_CLS}
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={saving}
              className="touch-target px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="touch-target px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold disabled:opacity-60"
            >
              {saving ? 'Đang lưu...' : 'Lưu mốc mới'}
            </button>
          </div>
        </form>
      </CenterModal>
    </div>
  );
}
