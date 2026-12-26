import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { formatCurrencyVND, formatDateTimeVN, resolveMediaUrl } from '../../utils/formatters';
import { toApiError } from '../../config/http';

/** Hộp thoại Admin Sàn thẩm định yêu cầu sự cố & lập phiếu hoàn tiền ([SAN-10]). */
export function IncidentDecisionModal({ open, incident, onClose, onDecide }) {
  const [chapNhan, setChapNhan] = useState(true);
  const [amount, setAmount] = useState('');
  const [payeeKey, setPayeeKey] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !incident) return;
    setChapNhan(true);
    setAmount(incident.con_lai || '');
    const def = (incident.tai_khoan || []).find((a) => a.mac_dinh) || incident.tai_khoan?.[0];
    setPayeeKey(def ? `${def.nhg_ma}|${def.so_tai_khoan}` : '');
    setNote('');
    setError('');
  }, [open, incident]);

  if (!incident) return null;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const payload = { chap_nhan: chapNhan, ghi_chu: note.trim() || undefined };
      if (chapNhan) {
        payload.so_tien_hoan = String(amount).trim();
        if (payeeKey) {
          const [nhg_ma, ttnt_kh_sotaikhoan] = payeeKey.split('|');
          payload.nhg_ma = nhg_ma;
          payload.ttnt_kh_sotaikhoan = ttnt_kh_sotaikhoan;
        }
      }
      await onDecide(incident.su_co_token, payload);
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <CenterModal open={open} title="Thẩm định yêu cầu sự cố" onClose={onClose} maxWidth="max-w-2xl">
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1 text-xs sm:text-sm">
          <p className="font-bold text-slate-900">{incident.tieu_de}</p>
          <p className="text-slate-600">{incident.mo_ta || 'Không có mô tả thêm.'}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-slate-500">
            <span>Khách: <strong className="text-slate-800">{incident.kh_ten}</strong> ({incident.kh_sdt})</span>
            <span>KDL: <EntityNewTabLink type="kdl" slug={incident.kdl_slug} label={incident.kdl_ten} className="text-xs" /></span>
            <span>Lập lúc: {formatDateTimeVN(incident.thoidiem_lap)}</span>
          </div>
          <div className="flex flex-wrap gap-x-4 pt-1 text-xs font-semibold">
            <span>Đã trả: <strong className="text-slate-900">{formatCurrencyVND(incident.da_thanh_toan)}</strong></span>
            <span>Đã hoàn: <strong className="text-amber-700">{formatCurrencyVND(incident.da_hoan)}</strong></span>
            <span>Còn tối đa: <strong className="text-brand-700">{formatCurrencyVND(incident.con_lai)}</strong></span>
          </div>
        </div>

        {(incident.minh_chung || []).length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {incident.minh_chung.map((mc, i) => (
              <a key={i} href={resolveMediaUrl(mc.hinh_anh)} target="_blank" rel="noopener noreferrer" className="aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                <img src={resolveMediaUrl(mc.hinh_anh)} alt={`Minh chứng ${i + 1}`} className="h-full w-full object-cover" />
              </a>
            ))}
          </div>
        )}

        {!incident.da_xu_ly && (
          <form onSubmit={submit} className="space-y-3 border-t border-slate-100 pt-3">
            <div className="flex gap-2">
              <button type="button" onClick={() => setChapNhan(true)} className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-bold ${chapNhan ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-300 bg-white text-slate-600'}`}>
                <CheckCircle2 className="h-4 w-4" /> Chấp thuận &amp; lập phiếu hoàn
              </button>
              <button type="button" onClick={() => setChapNhan(false)} className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-bold ${!chapNhan ? 'border-rose-600 bg-rose-50 text-rose-800' : 'border-slate-300 bg-white text-slate-600'}`}>
                <XCircle className="h-4 w-4" /> Từ chối hoàn tiền
              </button>
            </div>

            {chapNhan && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Số tiền hoàn (VNĐ) *</span>
                  <input type="number" step="1000" min="1" required value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500" />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">Tài khoản nhận của khách</span>
                  <select value={payeeKey} onChange={(e) => setPayeeKey(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500">
                    {(incident.tai_khoan || []).map((a) => (
                      <option key={`${a.nhg_ma}|${a.so_tai_khoan}`} value={`${a.nhg_ma}|${a.so_tai_khoan}`}>
                        {a.ten} · {a.so_tai_khoan} · {a.ten_chu_tk}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Ghi chú xử lý</span>
              <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Lý do chấp thuận hoặc từ chối..." className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
            </label>
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} disabled={busy} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Đóng</button>
              <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Lưu quyết định
              </button>
            </div>
          </form>
        )}
      </div>
    </CenterModal>
  );
}
