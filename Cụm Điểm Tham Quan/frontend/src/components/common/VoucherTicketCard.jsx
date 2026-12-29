import { CalendarClock, Boxes, Sparkles, TicketPercent } from 'lucide-react';
import { EntityNewTabLink } from './EntityNewTabLink';
import { formatCurrencyVND, formatDateTimeVN, resolveMediaUrl } from '../../utils/formatters';

/**
 * Thẻ voucher kiểu cuống vé dùng chung cho KH/KDL/Sàn.
 * Tuyệt đối không hiển thị `mgg_*_ma`; chỉ dùng dữ liệu đã che mã từ BE.
 */
export function VoucherTicketCard({ voucher, children, className = '' }) {
  if (!voucher) return null;
  const percent = Number(voucher.phantram || 0);
  const image = resolveMediaUrl(voucher.hinhanh);
  const active = voucher.trangthai !== false;
  const today = new Date(voucher.ketthuc);
  const expired = Number.isFinite(today.getTime()) && today.getTime() < Date.now();

  return (
    <article
      className={`relative flex rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm ${className}`}
    >
      <div className="relative w-24 sm:w-28 shrink-0 overflow-hidden bg-gradient-to-br from-brand-700 to-ocean-700 text-white flex flex-col items-center justify-center gap-1 px-2 py-4">
        {image && (
          <>
            <img src={image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <span aria-hidden="true" className="absolute inset-0 bg-teal-950/80" />
          </>
        )}
        <TicketPercent className="relative z-10 w-5 h-5 opacity-80" />
        <span className="relative z-10 text-2xl font-extrabold leading-none">
          {percent.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%
        </span>
        <span className="relative z-10 text-[10px] font-semibold uppercase tracking-wide opacity-85 text-center">
          {voucher.loai === 'san' ? 'Toàn sàn' : 'KDL'}
        </span>
      </div>

      <div className="flex-1 min-w-0 p-3.5 sm:p-4 space-y-2">
        <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
          <h3 className="font-bold text-slate-900 break-words">{voucher.ten}</h3>
          {voucher.trangthai !== undefined && (
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                active && !expired ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {active && !expired ? 'Đang hiệu lực' : expired ? 'Hết hạn' : 'Đã tắt'}
            </span>
          )}
        </div>

        {voucher.kdl_ten && (
          <p className="text-xs text-slate-500">
            Áp dụng tại{' '}
            <EntityNewTabLink type="kdl" slug={voucher.kdl_slug} label={voucher.kdl_ten} />
          </p>
        )}

        {voucher.mota && <p className="text-sm text-slate-600 line-clamp-2">{voucher.mota}</p>}

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 min-w-0">
            <CalendarClock className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className="truncate">Đến {formatDateTimeVN(voucher.ketthuc)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Boxes className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span>Còn {Number(voucher.soluongconlai || 0).toLocaleString('vi-VN')} lượt</span>
          </div>
          {voucher.giatri_don_toi_thieu ? (
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span>Đơn tối thiểu {formatCurrencyVND(voucher.giatri_don_toi_thieu)}</span>
            </div>
          ) : null}
          {voucher.so_tien_giam_toi_da ? (
            <div className="text-slate-600">Giảm tối đa {formatCurrencyVND(voucher.so_tien_giam_toi_da)}</div>
          ) : null}
        </dl>

        {children ? <div className="pt-1">{children}</div> : null}
      </div>
    </article>
  );
}
