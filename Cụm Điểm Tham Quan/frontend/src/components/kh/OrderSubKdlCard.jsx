import { Link } from 'react-router-dom';
import { CheckCircle2, Clock3, QrCode, Ticket } from 'lucide-react';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { ROUTES } from '../../constants/routes';
import { buildVietQrUrl, formatCurrencyVND, formatDateVN, formatDateTimeVN } from '../../utils/formatters';
import { ORDER_STATUS_STYLE, orderStatusLabel } from '../../utils/orderStatus';

function MoneyLine({ label, value, strong = false, negative = false }) {
  const zero = !/[1-9]/.test(String(value ?? '')); // tiền BE là chuỗi: không quy đổi Number
  return (
    <div className={`flex items-center justify-between gap-2 ${strong ? 'text-sm font-extrabold text-slate-900' : 'text-xs'}`}>
      <span className="text-slate-500">{label}</span>
      <span className="tabular-nums font-semibold text-slate-800">{negative && !zero ? '-' : ''}{formatCurrencyVND(value)}</span>
    </div>
  );
}

function PaymentBox({ sub }) {
  // Không quy đổi tiền sang Number (tránh float): chỉ cần biết chuỗi tiền có khác 0 hay không.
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
        <img
          src={qrUrl}
          alt={`Mã VietQR thanh toán cho ${sub.kdl_ten}`}
          className="h-40 w-40 rounded-lg border border-white bg-white object-contain"
        />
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

function TicketList({ ve }) {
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
      <Link
        to={ROUTES.KH_VE_CUA_TOI}
        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
      >
        <QrCode className="w-3.5 h-3.5" /> Xuất trình vé
      </Link>
    </div>
  );
}

/** Một đơn con theo KDL trong chi tiết hóa đơn: tiền, QR VietQR, mục vé và vé điện tử. */
export function OrderSubKdlCard({ sub }) {
  const badge = ORDER_STATUS_STYLE[sub.trang_thai] || 'bg-slate-50 text-slate-600 border-slate-200';
  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <EntityNewTabLink type="kdl" slug={sub.kdl_slug} label={sub.kdl_ten} className="text-sm font-bold" />
        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge}`}>
          {orderStatusLabel(sub.trang_thai)}
        </span>
      </div>

      <div className="space-y-1">
        <MoneyLine label="Tổng dịch vụ" value={sub.tong_dich_vu} />
        <MoneyLine label="Tổng điểm tham quan" value={sub.tong_diem_tham_quan} />
        <MoneyLine label="Giảm giá Khu du lịch" value={sub.giam_kdl} negative />
        <MoneyLine label="Giảm giá Sàn phân bổ" value={sub.giam_san} negative />
        <div className="border-t border-dashed border-slate-200 pt-1">
          <MoneyLine label="Khách thanh toán" value={sub.thanh_toan} strong />
        </div>
        <MoneyLine label="KDL thực nhận (sau chiết khấu Sàn)" value={sub.tien_kdl_thuc_nhan} />
      </div>

      <PaymentBox sub={sub} />
      <TicketList ve={sub.ve} />

      {sub.items.length > 0 && (
        <ul className="space-y-1.5">
          {sub.items.map((item) => (
            <li
              key={`${item.loai}:${item.slug}:${item.ngay}:${item.gio}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-2.5 py-1.5 text-xs"
            >
              <span className="min-w-0 text-slate-600">
                <EntityNewTabLink type={item.loai} slug={item.slug} label={item.ten} className="text-xs font-semibold" />
                <span className="text-slate-400"> · {formatDateVN(item.ngay)} {item.gio} · {item.dtv_ten}</span>
              </span>
              <span className="tabular-nums font-semibold text-slate-700">
                {item.soluong} × {formatCurrencyVND(item.dongia)} = {formatCurrencyVND(item.thanhtien)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {sub.lich_su.length > 0 && (
        <ul className="space-y-1 border-t border-slate-100 pt-2">
          {sub.lich_su.map((entry, index) => (
            <li key={`${entry.trang_thai}:${index}`} className="flex items-start gap-1.5 text-[11px] text-slate-500">
              <Clock3 className="mt-0.5 w-3 h-3 shrink-0" />
              <span>
                <span className="font-semibold text-slate-700">{orderStatusLabel(entry.trang_thai)}</span> ·{' '}
                {formatDateTimeVN(entry.thoidiem)}
                {entry.ghichu ? ` · ${entry.ghichu}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
