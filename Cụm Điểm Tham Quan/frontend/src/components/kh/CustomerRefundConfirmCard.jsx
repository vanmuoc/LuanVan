import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock3, ExternalLink, Loader2 } from 'lucide-react';
import { RefundStatusBadge } from '../common/RefundStatusBadge';
import { formatCurrencyVND, formatDateTimeVN, resolveMediaUrl } from '../../utils/formatters';
import { toApiError } from '../../config/http';

/** Thẻ hiển thị phiếu hoàn tiền cho Khách hàng: xem ảnh biên lai, xác nhận đã nhận hoặc khiếu nại. */
export function CustomerRefundConfirmCard({ refund, onConfirm, onDispute }) {
  const [disputing, setDisputing] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const canRespond = refund.trang_thai === 'CHO_KHACH_XAC_NHAN';
  const proofUrl = refund.hinh_anh ? resolveMediaUrl(refund.hinh_anh) : '';

  const handleConfirm = async () => {
    setBusy(true); setError('');
    try { await onConfirm?.(refund.ht_token); }
    catch (err) { setError(toApiError(err).message); }
    finally { setBusy(false); }
  };

  const handleDispute = async (e) => {
    e.preventDefault();
    if (!reason.trim()) { setError('Vui lòng nhập lý do chưa nhận được tiền'); return; }
    setBusy(true); setError('');
    try {
      await onDispute?.(refund.ht_token, reason.trim());
      setDisputing(false);
      setReason('');
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-slate-900">{refund.ht_kdl_ten}</p>
          <p className="text-slate-500">
            Số tiền hoàn: <strong className="text-accent-600 tabular-nums">{formatCurrencyVND(refund.so_tien)}</strong>
            {refund.nguoi_chuyen && ` · Người chuyển: ${refund.nguoi_chuyen === 'SAN' ? 'Sàn TMĐT' : 'Khu du lịch'}`}
          </p>
        </div>
        <RefundStatusBadge status={refund.trang_thai} />
      </div>

      {proofUrl && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white p-2">
          <a href={proofUrl} target="_blank" rel="noopener noreferrer" className="shrink-0">
            <img src={proofUrl} alt="Biên lai chuyển hoàn" className="h-16 w-16 rounded-lg object-cover border border-slate-200" />
          </a>
          <div className="min-w-0 flex-1 space-y-0.5 text-slate-600">
            <p className="font-semibold text-slate-800">Minh chứng chuyển tiền</p>
            {refund.ghi_chu_chuyen && <p className="truncate">{refund.ghi_chu_chuyen}</p>}
            {refund.thoidiem_chuyen && <p className="text-slate-400">Chuyển lúc {formatDateTimeVN(refund.thoidiem_chuyen)}</p>}
            <a href={proofUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
              Xem ảnh gốc <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}

      {canRespond && refund.han_xac_nhan && (
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-ocean-800">
          <Clock3 className="h-3.5 w-3.5 shrink-0" />
          Tự động chốt hoàn tất sau <strong>{formatDateTimeVN(refund.han_xac_nhan)}</strong> nếu bạn không khiếu nại.
        </p>
      )}

      {refund.ly_do_khieu_nai && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-rose-800 whitespace-pre-line">
          <strong>Ghi chú/Khiếu nại:</strong> {refund.ly_do_khieu_nai}
        </p>
      )}

      {error && <p className="font-semibold text-rose-600">{error}</p>}

      {canRespond && !disputing && (
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="button" disabled={busy} onClick={handleConfirm} className="touch-target inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            Xác nhận đã nhận tiền
          </button>
          <button type="button" disabled={busy} onClick={() => setDisputing(true)} className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white hover:bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            Khiếu nại chưa nhận được tiền
          </button>
        </div>
      )}

      {canRespond && disputing && (
        <form onSubmit={handleDispute} className="space-y-2 pt-1">
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Nhập lý do bạn chưa nhận được tiền..."
            className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-400"
          />
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => setDisputing(false)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">Hủy</button>
            <button type="submit" disabled={busy} className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60">Gửi khiếu nại</button>
          </div>
        </form>
      )}
    </div>
  );
}
