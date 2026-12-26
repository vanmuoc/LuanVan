import { useState } from 'react';
import { HandCoins, Upload } from 'lucide-react';
import { useKdlRefunds } from '../../hooks/useKdlRefunds';
import { useToast } from '../../contexts/ToastContext';
import { PageSkeleton } from '../common/PageSkeleton';
import { EmptyState, ErrorState } from '../common/EmptyState';
import { RefundStatusBadge, REFUND_STATUS_TABS } from '../common/RefundStatusBadge';
import { RefundVietQrProofModal } from '../common/RefundVietQrProofModal';
import { formatCurrencyVND, formatDateTimeVN } from '../../utils/formatters';

/** Tab danh sách phiếu hoàn tiền phía KDL kèm mở VietQR + tải biên lai ([KDL-14]). */
export function KdlRefundListSection() {
  const vm = useKdlRefunds();
  const toast = useToast();
  const [target, setTarget] = useState(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {REFUND_STATUS_TABS.map((t) => (
          <button
            key={t.value || 'all'}
            type="button"
            onClick={() => vm.changeStatus(t.value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              vm.status === t.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {vm.error ? (
        <ErrorState message={vm.error.message} onRetry={vm.reload} />
      ) : vm.loading ? (
        <PageSkeleton rows={4} />
      ) : vm.items.length === 0 ? (
        <EmptyState
          icon={HandCoins}
          title="Chưa có phiếu hoàn tiền nào"
          description="Khi phát sinh hoàn tiền thừa khi hủy đơn hoặc hoàn tiền sự cố được Sàn duyệt, phiếu sẽ hiển thị tại đây."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[740px] text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Phiếu hoàn</th>
                <th className="px-4 py-3 text-left">Khách nhận</th>
                <th className="px-4 py-3 text-left">Ngân hàng</th>
                <th className="px-4 py-3 text-right">Số tiền hoàn</th>
                <th className="px-4 py-3 text-left">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vm.items.map((row) => (
                <tr key={row.ht_token} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900">{row.ht_kdl_ten}</p>
                    <p className="text-xs text-slate-400">
                      {row.la_su_co ? 'Hoàn sự cố' : 'Hoàn hủy đơn'} · {formatDateTimeVN(row.thoidiem_lap)}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold text-slate-800">{row.kh_ten}</p>
                    <p className="text-slate-500">{row.kh_sdt}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">{row.ngan_hang?.ten}</p>
                    <p className="font-mono">{row.ngan_hang?.so_tai_khoan}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-extrabold text-accent-600 tabular-nums">
                    {formatCurrencyVND(row.so_tien)}
                  </td>
                  <td className="px-4 py-3"><RefundStatusBadge status={row.trang_thai} /></td>
                  <td className="px-4 py-3 text-right">
                    {['CHO_CHUYEN_TIEN', 'KHIEU_NAI_CHUA_NHAN'].includes(row.trang_thai) ? (
                      <button
                        type="button"
                        onClick={() => setTarget(row)}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-700 hover:bg-brand-800 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Upload className="h-3.5 w-3.5" /> Chuyển &amp; Lưu biên lai
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {vm.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button type="button" disabled={vm.page <= 1} onClick={() => vm.setPage(vm.page - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Trước</button>
          <span className="text-xs font-semibold text-slate-500 tabular-nums">{vm.page}/{vm.meta.totalPages}</span>
          <button type="button" disabled={vm.page >= vm.meta.totalPages} onClick={() => vm.setPage(vm.page + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Sau</button>
        </div>
      )}

      <RefundVietQrProofModal
        open={Boolean(target)}
        refund={target}
        onClose={() => setTarget(null)}
        onSubmit={async (htToken, payload) => {
          await vm.saveProof(htToken, payload);
          toast.success('Đã lưu minh chứng chuyển hoàn, chờ khách xác nhận');
        }}
      />
    </div>
  );
}
