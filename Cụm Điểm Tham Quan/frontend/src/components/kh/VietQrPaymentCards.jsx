import { Copy, Loader2, QrCode, ShieldAlert } from 'lucide-react';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { buildVietQrUrl, formatCurrencyVND } from '../../utils/formatters';

/** Phần đơn còn phải trả: đúng trạng thái chờ, có tiền và đã có tài khoản nhận tiền. */
export const isSubPending = (sub) =>
  sub.trang_thai === 'CHO_THANH_TOAN'
  && /[1-9]/.test(String(sub.thanh_toan ?? ''))
  && Boolean(sub.ngan_hang);

/** Một thẻ VietQR của một Khu du lịch; `locked` dùng khi đơn đã quá hạn giữ chỗ. */
export function VietQrCard({ sub, busy, locked = false, onCopy, onSimulate }) {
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
        <span
          className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${
            locked
              ? 'border-slate-300 bg-slate-100 text-slate-600'
              : 'border-amber-200 bg-amber-50 text-amber-700'
          }`}
        >
          {locked ? 'Tạm khóa' : 'Chờ thanh toán'}
        </span>
      </div>
      <div className={`flex flex-wrap items-start gap-3 ${locked ? 'opacity-40 grayscale' : ''}`}>
        {qrUrl && (
          <img
            src={qrUrl}
            alt={`Mã VietQR thanh toán cho ${sub.kdl_ten}`}
            loading="lazy"
            className="h-36 w-36 rounded-lg border border-white bg-white object-contain"
          />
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
            <button
              type="button"
              onClick={() => onCopy(sub.ma_doi_soat)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3 w-3" /> Copy
            </button>
          </p>
        </div>
      </div>
      {locked && (
        <p className="flex items-start gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-medium text-slate-600">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Đơn đã quá hạn thanh toán nên mã QR tạm khóa. Hệ thống đang chờ giao dịch cuối cùng trước khi hủy đơn.
        </p>
      )}
      {import.meta.env.DEV && !locked && (
        <button
          type="button"
          onClick={() => onSimulate(sub)}
          disabled={Boolean(busy)}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
        >
          {busy === sub.kdl_slug && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Giả lập SePay xác nhận thanh toán (Dev)
        </button>
      )}
    </section>
  );
}

/** Lưới các thẻ VietQR dùng chung cho trang thanh toán và modal ở Đơn hàng của tôi. */
export function VietQrPaymentCards({ subs = [], busy, locked = false, onCopy, onSimulate }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {subs.map((sub) => (
        <VietQrCard
          key={sub.kdl_slug}
          sub={sub}
          busy={busy}
          locked={locked}
          onCopy={onCopy}
          onSimulate={onSimulate}
        />
      ))}
    </div>
  );
}
