import { useEffect, useState } from 'react';
import { ImagePlus, Loader2, Send, Trash2 } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { CancelPayeePicker } from './CancelPayeePicker';
import { UPLOAD_RULES, validatePickedFile } from '../../utils/mediaUpload';
import { toApiError } from '../../config/http';

const keyOf = (a) => `${a.nhg_ma}|${a.ttnt_kh_sotaikhoan}`;

/** Hộp thoại báo cáo sự cố kèm ≥ 1 ảnh minh chứng & chọn tài khoản nhận hoàn ([KH-15]). */
export function ReportIncidentModal({ open, hdToken, sub, payees, onSubmit, onClose }) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [payeeKey, setPayeeKey] = useState('');
  const [files, setFiles] = useState([]);
  const [urls, setUrls] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle(''); setDesc(''); setFiles([]); setError('');
    const def = (payees.accounts || []).find((a) => a.ttnt_kh_macdinh) || payees.accounts?.[0];
    setPayeeKey(def ? keyOf(def) : '');
  }, [open, sub?.kdl_slug, payees.accounts]);

  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  if (!sub) return null;

  const pickFiles = (e) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    if (!raw.length) return;
    for (const f of raw) {
      const msg = validatePickedFile(f, 'image');
      if (msg) { setError(msg); return; }
    }
    if (files.length + raw.length > 5) { setError('Tối đa 5 ảnh minh chứng mỗi lần báo sự cố'); return; }
    setError('');
    setFiles((prev) => [...prev, ...raw]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) { setError('Vui lòng nhập tiêu đề sự cố'); return; }
    if (!files.length) { setError('Vui lòng tải lên ít nhất 1 ảnh minh chứng'); return; }
    if (!payeeKey) { setError('Vui lòng chọn tài khoản ngân hàng nhận tiền hoàn'); return; }
    const [nhg_ma, ttnt_kh_sotaikhoan] = payeeKey.split('|');
    setBusy(true); setError('');
    try {
      await onSubmit({
        hd_token: hdToken,
        kdl_slug: sub.kdl_slug,
        ycxlsc_kdl_ten: title.trim(),
        ycxlsc_kdl_mota: desc.trim() || undefined,
        nhg_ma,
        ttnt_kh_sotaikhoan,
        hinh_anh: files,
      });
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <CenterModal open={open} title={`Báo cáo sự cố — ${sub.kdl_ten}`} onClose={onClose} maxWidth="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-slate-700">Tiêu đề sự cố *</span>
          <input required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ví dụ: Dịch vụ không đúng mô tả / Không sử dụng được vé" className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold text-slate-700">Mô tả chi tiết</span>
          <textarea rows={3} maxLength={2000} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Nêu rõ thời điểm, vấn đề gặp phải..." className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </label>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-700">Ảnh minh chứng * (1–5 ảnh)</span>
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-100">
              <ImagePlus className="h-3.5 w-3.5" /> Chọn ảnh
              <input type="file" multiple accept={UPLOAD_RULES.image.accept} onChange={pickFiles} className="hidden" />
            </label>
          </div>
          {files.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {files.map((f, idx) => (
                <div key={`${f.name}-${idx}`} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                  {urls[idx] && <img src={urls[idx]} alt={f.name} className="h-full w-full object-cover" />}
                  <button type="button" onClick={() => setFiles((p) => p.filter((_, i) => i !== idx))} className="absolute top-1 right-1 rounded-full bg-rose-600 p-0.5 text-white"><Trash2 className="h-3 w-3" /></button>
                </div>
              ))}
            </div>
          )}
        </div>
        <CancelPayeePicker
          accounts={payees.accounts}
          banks={payees.banks}
          onLoadBanks={payees.loadBanks}
          onAddAccount={payees.addAccount}
          value={payeeKey}
          onChange={setPayeeKey}
        />
        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="touch-target rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Hủy</button>
          <button type="submit" disabled={busy} className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-accent-500 hover:bg-accent-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Gửi báo sự cố
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
