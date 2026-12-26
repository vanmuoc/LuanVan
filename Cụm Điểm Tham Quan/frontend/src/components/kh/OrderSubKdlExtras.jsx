import { Link } from 'react-router-dom';
import { CheckCircle2, QrCode, Ticket } from 'lucide-react';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { CustomerRefundConfirmCard } from './CustomerRefundConfirmCard';
import { ROUTES } from '../../constants/routes';
import { buildVietQrUrl, formatCurrencyVND, formatDateVN } from '../../utils/formatters';

export function OrderSubPaymentBox({ sub }) {
  const paid = sub.trang_thai !== 'CHO_THANH_TOAN' || !/[1-9]/.test(String(sub.thanh_toan ?? ''));
  if (paid || !sub.ngan_hang) {
    return (
      <p className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="w-4 h-4" /> Không cần thanh toán thêm cho Khu du lịch này.
      </p>
    );
  }
  const qrUrl = buildVietQrUrl({
    bin: sub.ngan_hang.bin,
    accountNo: sub.ngan_hang.so_tai_khoan,
    accountName: sub.ngan_hang.ten_chu_tk,
    amount: sub.thanh_toan,
    addInfo: sub.ma_doi_soat,
  });
  const bank = sub.ngan_hang;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/60 p-3">
      {qrUrl && (
        <img src={qrUrl} alt={`Mã VietQR thanh toán cho ${sub.kdl_ten}`} className="h-40 w-40 rounded-lg border border-white bg-white object-contain" />
      )}
      <div className="min-w-0 flex-1 space-y-1 text-xs text-slate-600">
        <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
          <QrCode className="w-4 h-4 text-brand-700" /> Quét VietQR để thanh toán
        </p>
        <p>Ngân hàng: <span className="font-semibold text-slate-800">{bank.ten}</span></p>
        <p>Số tài khoản: <span className="font-semibold text-slate-800">{bank.so_tai_khoan}</span></p>
        <p>Chủ tài khoản: <span className="font-semibold text-slate-800">{bank.ten_chu_tk}</span></p>
        <p>Số tiền: <span className="font-bold text-brand-800">{formatCurrencyVND(sub.thanh_toan)}</span></p>
        <p>Nội dung chuyển khoản: <span className="font-semibold text-slate-800">{sub.ma_doi_soat}</span></p>
      </div>
    </div>
  );
}

export function OrderSubTicketList({ ve }) {
  if (!ve?.length) return null;
  return (
    <div className="space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
      <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
        <Ticket className="w-4 h-4" /> Vé điện tử đã phát hành ({ve.length})
      </p>
      <ul className="space-y-1">
        {ve.map((ticket) => (
          <li key={ticket.ma_ve} className="rounded-lg bg-white px-2.5 py-1.5 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Vé {ticket.ma_ve}</span> ·{' '}
            <EntityNewTabLink type={ticket.loai} slug={ticket.slug} label={ticket.ten} className="text-xs" /> ·{' '}
            {formatDateVN(ticket.ngay)} {ticket.gio} · {ticket.dtv_ten}
            {ticket.da_checkin && <span className="ml-1 font-semibold text-emerald-700">(đã check-in)</span>}
          </li>
        ))}
      </ul>
      <Link to={ROUTES.KH_VE_CUA_TOI} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800">
        <QrCode className="w-3.5 h-3.5" /> Xuất trình vé
      </Link>
    </div>
  );
}

export function OrderSubIncidentRefunds({ sub, onConfirmRefund, onDisputeRefund }) {
  return (
    <>
      {(sub.su_co || []).length > 0 && (
        <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs">
          <p className="font-bold text-amber-900">Yêu cầu xử lý sự cố ({sub.su_co.length})</p>
          {sub.su_co.map((sc) => (
            <p key={sc.su_co_token} className="text-amber-800">
              • <strong>{sc.tieu_de}</strong> — {sc.da_xu_ly ? 'Sàn đã xử lý' : 'Đang chờ Sàn thẩm định'}
            </p>
          ))}
        </div>
      )}
      {(sub.hoan_tien || []).length > 0 && (
        <div className="space-y-2">
          {sub.hoan_tien.map((refund) => (
            <CustomerRefundConfirmCard
              key={refund.ht_token}
              refund={refund}
              onConfirm={onConfirmRefund}
              onDispute={onDisputeRefund}
            />
          ))}
        </div>
      )}
    </>
  );
}
