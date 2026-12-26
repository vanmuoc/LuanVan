import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Copy, Loader2, QrCode } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { toApiError } from '../../config/http';
import { buildVietQrUrl, formatCurrencyVND } from '../../utils/formatters';

const isPending = (sub) =>
  sub.trang_thai === 'CHO_THANH_TOAN' && /[1-9]/.test(String(sub.thanh_toan ?? '')) && Boolean(sub.ngan_hang);

function PayCard({ sub, busy, onCopy, onSimulate }) {
  const bank = sub.ngan_hang;
  const qrUrl = buildVietQrUrl({
    bin: bank.bin,
    accountNo: bank.so_tai_khoan,
    accountName: bank.ten_chu_tk,
    amount: sub.thanh_toan,
    addInfo: sub.ma_doi_soat,
  });
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <EntityNewTabLink type="kdl" slug={sub.kdl_slug} label={sub.kdl_ten} className="text-sm font-bold" />
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
          Chờ thanh toán
        </span>
      </div>
      <div className="flex flex-wrap items-start gap-3">
        {qrUrl && (
          <img src={qrUrl} alt={`Mã VietQR thanh toán cho ${sub.kdl_ten}`} loading="lazy"
            className="h-36 w-36 rounded-lg border border-white bg-white object-contain" />
        )}
        <div className="min-w-0 flex-1 space-y-1 text-xs text-slate-600">
          <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
            <QrCode className="h-4 w-4 text-brand-700" /> {formatCurrencyVND(sub.thanh_toan)}
          </p>
          <p>Ngân hàng: <span className="font-semibold text-slate-800">{bank.ten}</span></p>
          <p>Số tài khoản: <span className="font-semibold text-slate-800">{bank.so_tai_khoan}</span></p>
          <p>Chủ tài khoản: <span className="font-semibold text-slate-800">{bank.ten_chu_tk}</span></p>
          <p className="flex flex-wrap items-center gap-1.5">
            Nội dung: <span className="font-mono font-semibold text-slate-900">{sub.ma_doi_soat}</span>
            <button type="button" onClick={() => onCopy(sub.ma_doi_soat)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
              <Copy className="h-3 w-3" /> Copy
            </button>
          </p>
        </div>
      </div>
      {import.meta.env.DEV && (
        <button type="button" onClick={() => onSimulate(sub)} disabled={Boolean(busy)}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50">
          {busy === sub.kdl_slug && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Giả lập SePay xác nhận thanh toán (Dev)
        </button>
      )}
    </section>
  );
}

/** Modal thanh toán nhiều Thẻ VietQR theo từng KDL + tự động polling trạng thái mỗi 4 giây. */
export function MultiKdlVietQrPaymentModal({ open, detail, onClose, onRefresh, onSimulate }) {
  const [busyKey, setBusyKey] = useState('');
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);
  const pending = (detail?.don_con || []).filter(isPending);

  useEffect(() => {
    if (!open) return undefined;
    const timer = setInterval(async () => {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        await onRefresh?.();
      } finally {
        inFlight.current = false;
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [open, onRefresh]);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setMessage({ type: 'success', text: `Đã sao chép nội dung chuyển khoản ${code}.` });
    } catch (_) {
      setMessage({ type: 'error', text: 'Trình duyệt không cho phép sao chép, vui lòng ghi lại mã bên dưới.' });
    }
  };

  const simulate = async (sub) => {
    setBusyKey(sub.kdl_slug);
    setMessage(null);
    try {
      const result = await onSimulate?.(detail.hd_token, sub.kdl_slug);
      if (result?.matched) setMessage({ type: 'success', text: `SePay đã xác nhận thanh toán cho ${sub.kdl_ten}. Vé điện tử đã phát hành.` });
      else if (result?.duplicated) setMessage({ type: 'info', text: 'Giao dịch giả lập này đã được xử lý trước đó.' });
      else setMessage({ type: 'error', text: result?.message || 'Chưa thể khớp giao dịch giả lập.' });
    } catch (err) {
      setMessage({ type: 'error', text: toApiError(err).message });
    } finally {
      setBusyKey('');
    }
  };

  return (
    <CenterModal open={open} title="Thanh toán VietQR theo từng Khu du lịch" onClose={onClose} maxWidth="max-w-5xl">
      <div className="space-y-4">
        <p className="rounded-xl border border-brand-200 bg-brand-50/70 px-3 py-2 text-xs font-medium text-brand-900">
          Quét lần lượt từng thẻ QR để chuyển thẳng cho đúng Khu du lịch. Hệ thống tự kiểm tra trạng thái mỗi 4 giây và phát
          hành vé ngay khi SePay báo tiền vào.
        </p>
        {message && (
          <p className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : message.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}>{message.text}</p>
        )}
        {pending.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-10 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
            <p className="text-sm font-bold text-emerald-800">Toàn bộ phần đơn đã được thanh toán</p>
            <p className="text-xs text-emerald-700">Bạn có thể đóng hộp thoại và xem vé điện tử trong chi tiết đơn hàng.</p>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {pending.map((sub) => (
              <PayCard key={sub.kdl_slug} sub={sub} busy={busyKey} onCopy={copyCode} onSimulate={simulate} />
            ))}
          </div>
        )}
      </div>
    </CenterModal>
  );
}
