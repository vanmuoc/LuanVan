import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, RotateCcw } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { formatCurrencyVND, resolveMediaUrl } from '../../utils/formatters';
import { toApiError } from '../../config/http';

/** Hộp thoại Admin Sàn phân xử khiếu nại hoàn tiền chưa nhận (`KHIEU_NAI_CHUA_NHAN`). */
export function DisputeResolveModal({ open, refund, onClose, onResolve }) {
  const [ketLuan, setKetLuan] = useState('CHAP_NHAN');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) { setKetLuan('CHAP_NHAN'); setNote(''); setError(''); }
  }, [open, refund?.ht_token]);

  if (!refund) return null;
  const proofUrl = refund.hinh_anh ? resolveMediaUrl(refund.hinh_anh) : '';

  const submit = async (e) => {
    e.preventDefault();
    if (ketLuan === 'YEU_CAU_CHUYEN_LAI' && !note.trim()) {
      setError('Vui lòng nhập lý do yêu cầu chuyển lại');
      return;
    }
    setBusy(true); setError('');
    try {
      await onResolve(refund.ht_token, { ket_luan: ketLuan, ghi_chu: note.trim() || undefined });
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <CenterModal open={open} title="Phân xử khiếu nại hoàn tiền" onClose={onClose} maxWidth="max-w-lg">
      <form onSubmit={submit} className="space-y-3.5 text-sm">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 space-y-1">
          <p className="font-bold">Phiếu {refund.ht_kdl_ten} — {formatCurrencyVND(refund.so_tien)}</p>
          <p className="whitespace-pre-line">{refund.ly_do_khieu_nai || 'Khách báo chưa nhận được tiền.'}</p>
        </div>

        {proofUrl && (
          <a href={proofUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 hover:bg-slate-50">
            <img src={proofUrl} alt="Biên lai" className="h-16 w-16 rounded-lg object-cover border border-slate-200" />
            <span className="text-xs font-semibold text-brand-700 inline-flex items-center gap-1">
              Mở ảnh biên lai gốc <ExternalLink className="h-3.5 w-3.5" />
            </span>
          </a>
        )}

        <div className="flex gap-2">
          <button type="button" onClick={() => setKetLuan('CHAP_NHAN')} className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${ketLuan === 'CHAP_NHAN' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-300 text-slate-600'}`}>
            <CheckCircle2 className="h-4 w-4" /> Chốt đã hoàn tiền
          </button>
          <button type="button" onClick={() => setKetLuan('YEU_CAU_CHUYEN_LAI')} className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${ketLuan === 'YEU_CAU_CHUYEN_LAI' ? 'border-amber-600 bg-amber-50 text-amber-800' : 'border-slate-300 text-slate-600'}`}>
            <RotateCcw className="h-4 w-4" /> Yêu cầu chuyển lại
          </button>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">
            Ghi chú phân xử {ketLuan === 'YEU_CAU_CHUYEN_LAI' ? '*' : ''}
          </span>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Kết luận đối chiếu biên lai..." className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </label>
        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Hủy</button>
          <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Xác nhận
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
