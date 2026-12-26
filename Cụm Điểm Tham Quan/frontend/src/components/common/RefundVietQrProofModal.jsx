import { useEffect, useState } from 'react';
import { ImagePlus, Loader2, QrCode, Upload } from 'lucide-react';
import { CenterModal } from './CenterModal';
import { buildVietQrUrl, formatCurrencyVND } from '../../utils/formatters';
import { UPLOAD_RULES, validatePickedFile } from '../../utils/mediaUpload';
import { toApiError } from '../../config/http';

/** Hộp thoại dùng chung cho KDL & Admin Sàn: dựng VietQR tài khoản khách + tải biên lai chuyển hoàn. */
export function RefundVietQrProofModal({ open, refund, title = 'Chuyển tiền hoàn & Lưu minh chứng', onClose, onSubmit }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) { setFile(null); setNote(''); setError(''); }
  }, [open, refund?.ht_token]);

  useEffect(() => {
    if (!file) { setPreviewUrl(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!refund) return null;
  const bank = refund.ngan_hang || {};
  const qrUrl = buildVietQrUrl({
    bin: bank.bin,
    accountNo: bank.so_tai_khoan,
    accountName: bank.ten_chu_tk,
    amount: refund.so_tien,
    addInfo: `HOANTIEN ${refund.kh_sdt || ''}`.trim(),
  });

  const handleFile = (e) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    const msg = validatePickedFile(picked, 'image');
    if (msg) { setError(msg); return; }
    setError('');
    setFile(picked);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!file) { setError('Vui lòng tải lên ảnh chụp biên lai đã chuyển tiền'); return; }
    setBusy(true);
    setError('');
    try {
      await onSubmit(refund.ht_token, { hinhanh: file, ht_kdl_ghichuchuyen: note.trim() || undefined });
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <CenterModal open={open} title={title} onClose={onClose} maxWidth="max-w-2xl">
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[190px_minmax(0,1fr)] gap-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-4 items-center">
          <div className="mx-auto flex h-44 w-44 items-center justify-center rounded-xl border border-white bg-white p-1.5 shadow-sm">
            {qrUrl ? (
              <img src={qrUrl} alt="VietQR hoàn tiền khách hàng" className="h-full w-full object-contain" />
            ) : (
              <QrCode className="h-12 w-12 text-slate-300" />
            )}
          </div>
          <div className="space-y-1 text-xs sm:text-sm text-slate-600">
            <p className="font-bold text-slate-900">{refund.ht_kdl_ten}</p>
            <p>Khách nhận: <strong className="text-slate-800">{refund.kh_ten}</strong> {refund.kh_sdt ? `(${refund.kh_sdt})` : ''}</p>
            <p>Ngân hàng: <strong className="text-slate-800">{bank.ten || '—'}</strong></p>
            <p>Số tài khoản: <strong className="font-mono text-slate-900">{bank.so_tai_khoan || '—'}</strong></p>
            <p>Chủ tài khoản: <strong className="text-slate-900">{bank.ten_chu_tk || '—'}</strong></p>
            <p>Số tiền hoàn: <strong className="text-base font-extrabold text-accent-600 tabular-nums">{formatCurrencyVND(refund.so_tien)}</strong></p>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">Ảnh biên lai chuyển tiền *</label>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-brand-500 transition">
            {previewUrl ? (
              <img src={previewUrl} alt="Xem trước biên lai" className="max-h-48 rounded-lg object-contain" />
            ) : (
              <>
                <ImagePlus className="h-7 w-7 text-brand-700" />
                <span className="text-xs font-semibold text-slate-600">Bấm chọn ảnh chụp biên lai (tối đa 5 MB)</span>
              </>
            )}
            <input type="file" accept={UPLOAD_RULES.image.accept} onChange={handleFile} className="hidden" />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-sm font-semibold text-slate-700">Ghi chú / Mã giao dịch ngân hàng</span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            placeholder="Ví dụ: FT26122600123 - Đã chuyển từ Vietcombank"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </label>

        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} disabled={busy} className="touch-target rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">
            Hủy
          </button>
          <button type="submit" disabled={busy} className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Lưu minh chứng đã chuyển tiền
          </button>
        </div>
      </form>
    </CenterModal>
  );
}
