import { QrCode, XCircle } from 'lucide-react';
import { EntityNewTabLink } from './EntityNewTabLink';
import { formatCurrencyVND, formatDateTimeVN } from '../../utils/formatters';

/** Bảng lịch sử phiếu tất toán phí sàn (PTTPS) / trợ giá KDL (PTTG). */
export function SettlementTicketTable({ kind, tickets = [], onOpen, onCancel, showKdl = false }) {
  const isFee = kind === 'PTTPS';
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[820px] text-sm">
        <thead className="bg-slate-50 text-xs font-bold text-slate-600">
          <tr>
            <th className="px-4 py-3 text-left">Phiếu {kind}</th>
            {showKdl && <th className="px-4 py-3 text-left">Khu du lịch</th>}
            <th className="px-4 py-3 text-left">Ngân hàng nhận</th>
            <th className="px-4 py-3 text-right">Số tiền</th>
            <th className="px-4 py-3 text-left">Trạng thái</th>
            <th className="px-4 py-3 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tickets.map((t) => {
            const code = isFee ? t.pttps_ma : t.pttg_ma;
            const bank = t.ngan_hang || {};
            return (
              <tr key={code} className="hover:bg-slate-50/60">
                <td className="px-4 py-3">
                  <p className="font-mono text-sm font-extrabold text-brand-800">{code}</p>
                  <p className="text-xs text-slate-400">
                    Tạo {formatDateTimeVN(t.thoidiem_tao)} · {t.so_don} phần đơn
                  </p>
                  {t.ghi_chu && <p className="text-xs text-slate-500">Ghi chú: {t.ghi_chu}</p>}
                </td>
                {showKdl && (
                  <td className="px-4 py-3">
                    <EntityNewTabLink
                      type="kdl"
                      slug={t.kdl_slug}
                      label={t.kdl_ten || 'Khu du lịch'}
                      className="text-xs font-bold"
                    />
                  </td>
                )}
                <td className="px-4 py-3 text-xs text-slate-600">
                  <p className="font-semibold text-slate-800">{bank.ten || '—'}</p>
                  <p className="font-mono">{bank.so_tai_khoan || '—'}</p>
                  <p className="text-[11px] text-slate-400">{bank.ten_chu_tk || ''}</p>
                </td>
                <td className="px-4 py-3 text-right">
                  <p className="font-extrabold text-accent-600 tabular-nums">{formatCurrencyVND(t.tong_tien)}</p>
                  <p className="text-[11px] text-slate-400">{t.so_don} đơn</p>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      t.da_thanh_toan
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {t.da_thanh_toan ? 'Đã thanh toán' : 'Chờ thanh toán'}
                  </span>
                  {t.da_thanh_toan && (
                    <p className="mt-1 text-[11px] text-slate-400">{formatDateTimeVN(t.thoidiem_thanh_toan)}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpen?.(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-800 hover:bg-brand-100"
                    >
                      <QrCode className="h-3.5 w-3.5" /> VietQR
                    </button>
                    {!t.da_thanh_toan && onCancel && (
                      <button
                        type="button"
                        onClick={() => onCancel(t)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Hủy phiếu
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
