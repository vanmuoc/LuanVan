import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, CheckCircle2, Clock3, Loader2, QrCode, ReceiptText, ShieldCheck, XCircle,
} from 'lucide-react';
import { useKhPayment } from '../../hooks/useKhPayment';
import { useToast } from '../../contexts/ToastContext';
import { toApiError } from '../../config/http';
import { PageSkeleton } from '../../components/common/PageSkeleton';
import { ErrorState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { VietQrPaymentCards, isSubPending } from '../../components/kh/VietQrPaymentCards';
import { formatCurrencyVND, formatDateTimeVN, formatDuration } from '../../utils/formatters';
import { ROUTES } from '../../constants/routes';

function StateBanner({ tone, icon: Icon, title, children }) {
  const styles = {
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    rose: 'border-rose-200 bg-rose-50 text-rose-900',
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    slate: 'border-slate-200 bg-slate-50 text-slate-800',
  };
  return (
    <section className={`rounded-2xl border p-4 ${styles[tone] || styles.slate}`}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-6 w-6 shrink-0" />
        <div className="min-w-0 space-y-1">
          <h2 className="text-base font-extrabold">{title}</h2>
          <div className="text-sm leading-relaxed">{children}</div>
        </div>
      </div>
    </section>
  );
}

export default function KhPaymentPage() {
  const { hdToken } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const payment = useKhPayment(hdToken);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [simulateBusy, setSimulateBusy] = useState('');
  const [simulateMessage, setSimulateMessage] = useState(null);

  if (payment.phase === 'dang_tai') return <PageSkeleton rows={4} />;
  if (payment.phase === 'loi') {
    return <ErrorState message={payment.error?.message || 'Không thể tải đơn hàng'} onRetry={payment.reload} />;
  }

  const detail = payment.detail;
  const pending = (detail.don_con || []).filter(isSubPending);
  const paid = (detail.don_con || []).filter((sub) => sub.trang_thai !== 'CHO_THANH_TOAN');
  const conLaiTien = pending.reduce((sum, sub) => sum + Math.round(Number(sub.thanh_toan) || 0), 0);
  const locked = payment.phase === 'dang_xac_nhan' || payment.phase === 'da_het_han';
  const canCancelHold = payment.phase === 'cho_thanh_toan' || payment.phase === 'dang_xac_nhan';

  const simulate = async (sub) => {
    setSimulateBusy(sub.kdl_slug);
    setSimulateMessage(null);
    try {
      const result = await payment.simulate(sub);
      if (result?.matched) setSimulateMessage({ tone: 'emerald', text: `SePay đã xác nhận thanh toán cho ${sub.kdl_ten}.` });
      else if (result?.duplicated) setSimulateMessage({ tone: 'amber', text: 'Giao dịch giả lập này đã được xử lý trước đó.' });
      else setSimulateMessage({ tone: 'rose', text: result?.message || 'Chưa thể khớp giao dịch giả lập.' });
    } catch (err) {
      setSimulateMessage({ tone: 'rose', text: toApiError(err).message });
    } finally {
      setSimulateBusy('');
    }
  };

  const submitCancel = async () => {
    try {
      const result = await payment.cancelNow();
      setConfirmOpen(false);
      if (result?.da_huy) {
        toast.success('Đã hủy đơn giữ chỗ. Lịch trình vẫn được giữ trong giỏ để đặt lại.');
        navigate(ROUTES.LICH_TRINH);
      } else {
        toast.info(result?.thong_diep || 'Chưa thể hủy đơn lúc này.');
      }
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4 py-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to={ROUTES.LICH_TRINH}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Về giỏ lịch trình (giữ đơn trong thời gian giữ chỗ)
          </Link>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
            <QrCode className="h-6 w-6 text-brand-700" /> Thanh toán đơn hàng
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {detail.lt?.lt_ten} · Lập lúc {formatDateTimeVN(detail.thoidiemlap)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Còn phải trả</p>
          <p className="text-lg font-extrabold text-brand-800 tabular-nums">{formatCurrencyVND(conLaiTien)}</p>
        </div>
      </div>

      {payment.phase === 'thanh_cong' && (
        <StateBanner tone="emerald" icon={CheckCircle2} title="Thanh toán thành công">
          <p>Toàn bộ Khu du lịch trong đơn đã được xác nhận. Vé điện tử đã được phát hành.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              to={ROUTES.KH_VE_CUA_TOI}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              Xem vé điện tử
            </Link>
            <Link
              to={ROUTES.KH_DON_HANG}
              className="rounded-xl border border-emerald-300 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              Xem đơn hàng
            </Link>
          </div>
        </StateBanner>
      )}

      {payment.phase === 'mot_phan' && (
        <StateBanner tone="amber" icon={ShieldCheck} title="Đơn đã được thanh toán một phần">
          <p>
            Đã có {paid.length}/{detail.don_con.length} Khu du lịch thanh toán xong nên đồng hồ giữ chỗ đã dừng.
            Phần còn lại thanh toán tiếp tại Đơn hàng của tôi.
          </p>
          <div className="mt-3">
            <Link
              to={ROUTES.KH_DON_HANG}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800"
            >
              <ReceiptText className="h-3.5 w-3.5" /> Xem đơn hàng &amp; thanh toán tiếp
            </Link>
          </div>
        </StateBanner>
      )}

      {(payment.phase === 'cho_thanh_toan' || payment.phase === 'dang_xac_nhan') && (
        <section
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${
            payment.phase === 'cho_thanh_toan'
              ? 'border-brand-200 bg-brand-50/70'
              : 'border-amber-200 bg-amber-50'
          }`}
        >
          <div className="flex items-start gap-3">
            <Clock3 className={`mt-0.5 h-6 w-6 ${payment.phase === 'cho_thanh_toan' ? 'text-brand-700' : 'text-amber-600'}`} />
            <div>
              {payment.phase === 'cho_thanh_toan' ? (
                <>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">Thời gian giữ chỗ còn lại</p>
                  <p className="text-3xl font-extrabold tabular-nums text-brand-900">{formatDuration(payment.conLai)}</p>
                  <p className="text-xs text-brand-900/80">
                    Hết giờ mà chưa thanh toán, đơn sẽ tự hủy và lịch trình vẫn được giữ trong giỏ để bạn đặt lại.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-bold text-amber-900">Đã hết thời gian giữ chỗ</p>
                  <p className="text-xs text-amber-800">
                    Mã QR đã tạm khóa. Hệ thống đang chờ xác nhận giao dịch cuối cùng rồi sẽ hủy đơn nếu chưa có tiền vào.
                  </p>
                </>
              )}
            </div>
          </div>
          {payment.phase === 'cho_thanh_toan' && (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
            >
              <XCircle className="h-3.5 w-3.5" /> Đóng và hủy đơn
            </button>
          )}
        </section>
      )}

      {payment.phase === 'da_het_han' && (
        <StateBanner tone="amber" icon={Loader2} title="Đang hủy đơn do quá hạn thanh toán">
          <p>Vui lòng chờ trong giây lát, lịch trình sẽ được trả lại giỏ để bạn đặt lại.</p>
        </StateBanner>
      )}

      {payment.phase === 'da_huy' && (
        <StateBanner tone="rose" icon={XCircle} title="Đơn đã bị hủy do quá hạn thanh toán">
          <p>Chưa có Khu du lịch nào thanh toán nên đơn đã được hủy an toàn. Lịch trình vẫn nằm trong giỏ để bạn đặt lại.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              to={ROUTES.LICH_TRINH}
              className="rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800"
            >
              Về giỏ lịch trình
            </Link>
            <Link
              to={ROUTES.KH_DON_HANG}
              className="rounded-xl border border-rose-300 px-4 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100"
            >
              Xem đơn hàng
            </Link>
          </div>
        </StateBanner>
      )}

      {simulateMessage && (
        <p
          className={`rounded-xl border px-3 py-2 text-sm font-semibold ${
            simulateMessage.tone === 'emerald'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : simulateMessage.tone === 'rose'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          {simulateMessage.text}
        </p>
      )}

      {pending.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <QrCode className="h-4 w-4 text-brand-700" /> Quét VietQR cho từng Khu du lịch
          </h2>
          <VietQrPaymentCards
            subs={pending}
            busy={simulateBusy}
            locked={locked}
            onCopy={async (code) => {
              try {
                await navigator.clipboard.writeText(code);
                toast.success(`Đã sao chép nội dung ${code}`);
              } catch (_) {
                toast.info(`Nội dung chuyển khoản: ${code}`);
              }
            }}
            onSimulate={simulate}
          />
        </section>
      )}

      {paid.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-bold text-slate-800">Khu du lịch đã thanh toán</h2>
          <ul className="mt-2 space-y-1.5">
            {paid.map((sub) => (
              <li key={sub.kdl_slug} className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> {sub.kdl_ten}
                </span>
                <span className="tabular-nums text-slate-500">{formatCurrencyVND(sub.thanh_toan)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {payment.phase === 'cho_thanh_toan' && payment.cancelState?.running && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang xử lý…
        </p>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Đóng và hủy đơn giữ chỗ?"
        message="Đơn sẽ bị hủy ngay và lịch trình được giữ lại trong giỏ để bạn đặt lại. Thao tác này không thể hoàn tác."
        confirmLabel="Hủy đơn"
        cancelLabel="Ở lại thanh toán"
        loading={payment.cancelState?.running}
        onConfirm={submitCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
