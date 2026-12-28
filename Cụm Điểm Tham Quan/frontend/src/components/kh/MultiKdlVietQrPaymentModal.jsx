import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { CenterModal } from '../common/CenterModal';
import { toApiError } from '../../config/http';
import { VietQrPaymentCards, isSubPending } from './VietQrPaymentCards';

/** Modal thanh toán nhiều Thẻ VietQR theo từng KDL + tự động polling trạng thái mỗi 4 giây. */
export function MultiKdlVietQrPaymentModal({ open, detail, onClose, onRefresh, onSimulate }) {
  const [busyKey, setBusyKey] = useState('');
  const [message, setMessage] = useState(null);
  const inFlight = useRef(false);
  const pending = (detail?.don_con || []).filter(isSubPending);
  // Đơn quá hạn giữ chỗ (và chưa KDL nào trả) thì khóa QR để tránh khách chuyển tiền vào đơn sắp hủy.
  const locked = Boolean(detail && detail.co_the_thanh_toan === false);
  const daHuy = detail?.trang_thai === 'DA_HUY';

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
      if (result?.matched) {
        setMessage({
          type: 'success',
          text: `SePay đã xác nhận thanh toán cho ${sub.kdl_ten}. Vé điện tử đã phát hành.`,
        });
      } else if (result?.duplicated) {
        setMessage({ type: 'info', text: 'Giao dịch giả lập này đã được xử lý trước đó.' });
      } else {
        setMessage({ type: 'error', text: result?.message || 'Chưa thể khớp giao dịch giả lập.' });
      }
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
        {locked && !daHuy && (
          <p className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            Đơn đã quá hạn giữ chỗ nên mã QR tạm khóa. Hệ thống đang chờ giao dịch cuối cùng; thanh toán mới cần đặt lại đơn.
          </p>
        )}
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
          daHuy ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-10 text-center">
              <XCircle className="h-10 w-10 text-rose-500" />
              <p className="text-sm font-bold text-rose-800">Đơn hàng đã bị hủy</p>
              <p className="text-xs text-rose-700">Đơn đã quá hạn thanh toán. Lịch trình vẫn được giữ trong giỏ để bạn đặt lại.</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-10 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-600" />
              <p className="text-sm font-bold text-emerald-800">Toàn bộ phần đơn đã được thanh toán</p>
              <p className="text-xs text-emerald-700">Bạn có thể đóng hộp thoại và xem vé điện tử trong chi tiết đơn hàng.</p>
            </div>
          )
        ) : (
          <VietQrPaymentCards
            subs={pending}
            busy={busyKey}
            locked={locked}
            onCopy={copyCode}
            onSimulate={simulate}
          />
        )}
      </div>
    </CenterModal>
  );
}
