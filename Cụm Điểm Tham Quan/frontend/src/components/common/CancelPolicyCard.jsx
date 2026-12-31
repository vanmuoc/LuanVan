import { Info, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatShortDateVN } from '../../utils/formatters';

function formatPercent(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  return n.toFixed(2).replace(/\.?0+$/, '');
}

function KdlScope({ kdlTen, kdlSlug }) {
  if (!kdlTen) return null;
  return (
    <p className="text-xs text-slate-500">
      Áp dụng cho phần đơn của{' '}
      {kdlSlug ? (
        <Link
          to={`/khu-du-lich/${encodeURIComponent(kdlSlug)}`}
          className="font-semibold text-brand-700 hover:underline"
        >
          {kdlTen}
        </Link>
      ) : (
        <span className="font-semibold text-slate-700">{kdlTen}</span>
      )}{' '}
      trong đơn.
    </p>
  );
}

function EmptyPolicyCard({ kdlTen, kdlSlug }) {
  return (
    <section
      aria-label="Chính sách hủy đơn"
      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 shadow-sm"
    >
      <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
        <Info className="w-4 h-4 text-slate-500" />
        Chính sách hủy đơn
      </h2>
      <KdlScope kdlTen={kdlTen} kdlSlug={kdlSlug} />
      <p className="text-sm leading-relaxed text-slate-600">
        Khu du lịch chưa công bố chính sách hủy cho đơn đã thanh toán. Đơn chờ thanh toán vẫn được hủy miễn phí.
      </p>
    </section>
  );
}

/** Chính sách hủy theo KDL: dùng chung cho trang KDL, Dịch vụ và Điểm tham quan. */
export function CancelPolicyCard({ policy, kdlTen, kdlSlug }) {
  if (!policy) return <EmptyPolicyCard kdlTen={kdlTen} kdlSlug={kdlSlug} />;

  const percent = Number(policy.phan_tram);
  const isFree = !Number.isFinite(percent) || percent <= 0;
  const hours = policy.thoi_gian_doi;
  const hasHours = hours !== null && hours !== undefined;
  const isZeroHours = hasHours && Number(hours) === 0;
  const feeText = isFree
    ? 'Miễn phí hủy'
    : `Phí hủy ${formatPercent(percent)}% giá trị dịch vụ/điểm tham quan của KDL trong đơn`;
  const windowText = !hasHours
    ? 'Không giới hạn số giờ trước giờ nhận vé'
    : isZeroHours
      ? 'Được hủy đến sát giờ nhận vé'
      : `Phải hủy trước giờ nhận vé trên ${Number(hours)} giờ`;

  return (
    <section
      aria-label="Chính sách hủy đơn"
      className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-brand-700" />
          Chính sách hủy đơn
        </h2>
        {policy.ten && (
          <span
            className="max-w-[55%] shrink-0 truncate rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
            title={policy.ten}
          >
            {policy.ten}
          </span>
        )}
      </div>

      <KdlScope kdlTen={kdlTen} kdlSlug={kdlSlug} />

      <div className="space-y-1.5 text-sm leading-relaxed text-slate-600">
        <p>
          <span className="text-slate-500">Đơn chưa thanh toán: </span>
          <strong className="font-semibold text-emerald-700">Hủy miễn phí</strong>
        </p>
        <p>
          <span className="text-slate-500">Đơn đã thanh toán: </span>
          <strong className={`font-semibold ${isFree ? 'text-emerald-700' : 'text-slate-800'}`}>{feeText}</strong>
        </p>
        <p>
          <span className="text-slate-500">Thời hạn: </span>
          <strong className="font-semibold text-slate-800">{windowText}</strong>
        </p>
        <p>
          <span className="text-slate-500">Điều kiện: </span>
          <span>Chưa check-in vé nào và trước giờ nhận vé sớm nhất trong đơn.</span>
        </p>
      </div>

      {hasHours && !isZeroHours && (
        <p className="text-xs leading-relaxed text-amber-700">
          Lưu ý: Đơn thanh toán khi còn từ {Number(hours)} giờ trở xuống trước giờ nhận vé sẽ không thể hủy.
        </p>
      )}

      {!isFree && (
        <p className="text-xs leading-relaxed text-slate-500">
          Phí hủy tính trên giá niêm yết trước khuyến mãi, tối đa bằng số tiền đã thanh toán. Phần còn lại
          được hoàn theo quy trình hoàn tiền của Sàn.
        </p>
      )}

      {policy.mo_ta && (
        <p className="border-t border-slate-100 pt-3 text-sm leading-relaxed text-slate-600 whitespace-pre-line">
          {policy.mo_ta}
        </p>
      )}

      <p className="border-t border-slate-100 pt-2 text-[11px] text-slate-400">
        {policy.ap_dung_tu ? `Áp dụng từ ${formatShortDateVN(policy.ap_dung_tu)} · ` : ''}
        Chính sách áp dụng tại thời điểm hủy đơn.
      </p>
    </section>
  );
}
