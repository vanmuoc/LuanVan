import { FlaskConical, Loader2, QrCode } from 'lucide-react';
import { CenterModal } from './CenterModal';
import { EntityNewTabLink } from './EntityNewTabLink';
import { buildVietQrUrl, formatCurrencyVND, formatDateTimeVN } from '../../utils/formatters';

/** Hộp thoại VietQR thanh toán phiếu PTTPS (KDL trả Sàn) / PTTG (Sàn trả KDL). */
export function SettlementTicketQrModal({
  open,
  kind,
  ticket,
  onClose,
  onSimulate,
  simulating = false,
  canSimulate = false,
}) {
  if (!ticket) return null;
  const isFee = kind === 'PTTPS';
  const code = isFee ? ticket.pttps_ma : ticket.pttg_ma;
  const bank = ticket.ngan_hang || {};
  const qrUrl = buildVietQrUrl({
    bin: bank.bin,
    accountNo: bank.so_tai_khoan,
    accountName: bank.ten_chu_tk,
    amount: ticket.tong_tien,
    addInfo: code,
  });

  return (
    <CenterModal
      open={open}
      title={isFee ? 'VietQR tất toán phí sàn (PTTPS)' : 'VietQR chuyển trợ giá KDL (PTTG)'}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-4 sm:grid-cols-[200px_minmax(0,1fr)]">
          <div className="mx-auto flex h-48 w-48 items-center justify-center rounded-xl border border-white bg-white p-1.5 shadow-sm">
            {qrUrl ? (
              <img src={qrUrl} alt={`VietQR ${code}`} className="h-full w-full object-contain" />
            ) : (
              <QrCode className="h-12 w-12 text-slate-300" />
            )}
          </div>
          <div className="space-y-1.5 text-xs text-slate-600 sm:text-sm">
            <p className="text-base font-extrabold">
              <EntityNewTabLink
                type="kdl"
                slug={ticket.kdl_slug}
                label={isFee ? (ticket.kdl_ten || 'Khu du lịch') : (ticket.kdl_ten || 'Khu du lịch nhận trợ giá')}
                className="text-base font-extrabold"
              />
            </p>
            <p>
              Mã nội dung SePay:{' '}
              <span className="rounded bg-white px-2 py-0.5 font-mono text-base font-extrabold text-brand-800">
                {code}
              </span>
            </p>
            <p>Ngân hàng nhận: <strong className="text-slate-800">{bank.ten || '—'}</strong></p>
            <p>Số tài khoản: <strong className="font-mono text-slate-900">{bank.so_tai_khoan || '—'}</strong></p>
            <p>Chủ tài khoản: <strong className="text-slate-900">{bank.ten_chu_tk || '—'}</strong></p>
            <p>
              Số tiền: <strong className="text-base font-extrabold text-accent-600 tabular-nums">{formatCurrencyVND(ticket.tong_tien)}</strong>
            </p>
            <p className="text-[11px] text-slate-500">
              Khi chuyển khoản, ghi đúng nội dung <strong>{code}</strong> để SePay bóc tách và xác nhận tự động.
            </p>
          </div>
        </div>

        <div className="grid gap-1 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 sm:grid-cols-2">
          <span>Tạo lúc: <strong className="text-slate-800">{formatDateTimeVN(ticket.thoidiem_tao)}</strong></span>
          <span>Gồm: <strong className="text-slate-800">{ticket.so_don} phần đơn</strong></span>
          <span>
            Trạng thái:{' '}
            <strong className={ticket.da_thanh_toan ? 'text-emerald-700' : 'text-amber-700'}>
              {ticket.da_thanh_toan ? 'Đã thanh toán' : 'Chờ thanh toán'}
            </strong>
          </span>
          {ticket.da_thanh_toan && (
            <span>Xác nhận lúc: <strong className="text-slate-800">{formatDateTimeVN(ticket.thoidiem_thanh_toan)}</strong></span>
          )}
          {ticket.ghi_chu && <span className="sm:col-span-2">Ghi chú: <strong className="text-slate-800">{ticket.ghi_chu}</strong></span>}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          {canSimulate && !ticket.da_thanh_toan && onSimulate && (
            <button
              type="button"
              onClick={onSimulate}
              disabled={simulating}
              className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
              title="Chỉ mở ở môi trường phát triển: giả lập webhook SePay xác nhận thanh toán"
            >
              {simulating ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4" />}
              Giả lập SePay (dev)
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={simulating}
            className="touch-target rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Đóng
          </button>
        </div>
      </div>
    </CenterModal>
  );
}
