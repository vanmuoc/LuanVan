import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, Clock3, ExternalLink, MapPin, Ticket } from 'lucide-react';
import { EntityNewTabLink } from '../common/EntityNewTabLink';
import { formatDateVN, formatDateTimeVN } from '../../utils/formatters';
import { resolveGoogleMapsUrl } from '../../utils/googleMaps';

/** Thẻ vé điện tử tối ưu màn hình điện thoại: QR lớn + mã vé chữ rõ để nhập tay khi mất mạng. */
export function MobileTicketPassCard({ ticket }) {
  const mapUrl = resolveGoogleMapsUrl(ticket?.kdl_gps);
  return (
    <article
      className={`w-full overflow-hidden rounded-3xl border-2 bg-white shadow-lg ${
        ticket.da_checkin ? 'border-slate-200' : 'border-brand-600'
      }`}
    >
      <header className="flex items-center justify-between gap-2 bg-gradient-to-br from-brand-700 to-ocean-600 px-4 py-3 text-white">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-100">
            {ticket.loai === 'dich-vu' ? 'Vé dịch vụ' : 'Vé điểm tham quan'}
          </p>
          <p className="text-sm font-extrabold">{ticket.khung_gio || ticket.gio}</p>
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
          ticket.da_checkin ? 'bg-white/90 text-slate-700' : 'bg-emerald-400/90 text-emerald-950'
        }`}>
          {ticket.da_checkin ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Ticket className="w-3.5 h-3.5" />}
          {ticket.da_checkin ? 'Đã sử dụng' : 'Chưa sử dụng'}
        </span>
      </header>

      <div className="flex flex-col items-center gap-2 border-b border-dashed border-slate-200 px-4 py-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <QRCodeSVG value={ticket.ma_ve} size={196} level="M" />
        </div>
        <p className="select-all font-mono text-lg font-extrabold tracking-[0.18em] text-slate-900">{ticket.ma_ve}</p>
        <p className="text-center text-[11px] text-slate-500">Đưa mã này cho nhân viên Khu du lịch để check-in tại cổng.</p>
      </div>

      <div className="space-y-2 px-4 py-4 text-xs text-slate-600">
        <p className="text-sm font-bold leading-snug text-slate-900">
          <EntityNewTabLink type={ticket.loai} slug={ticket.slug} label={ticket.ten} className="text-sm font-bold" />
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-brand-700" />
            <EntityNewTabLink type="kdl" slug={ticket.kdl_slug} label={ticket.kdl_ten} className="text-xs font-semibold" />
          </p>
          {mapUrl && (
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 hover:bg-brand-100 transition"
            >
              <span>Chỉ đường Google Maps</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
          )}
        </div>
        {ticket.khu_ten && <p className="text-slate-500">Khu dịch vụ: <span className="font-semibold text-slate-700">{ticket.khu_ten}</span></p>}
        <p className="flex items-center gap-1.5 font-medium text-slate-700">
          <Clock3 className="w-3.5 h-3.5 shrink-0 text-brand-700" />
          {formatDateVN(ticket.ngay)} · {ticket.gio} · {ticket.dtv_ten}
        </p>
        {ticket.da_checkin && ticket.thoidiem_checkin && (
          <p className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500">
            Đã check-in lúc {formatDateTimeVN(ticket.thoidiem_checkin)}.
          </p>
        )}
      </div>
    </article>
  );
}
